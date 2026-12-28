import "server-only";
import { randomBytes } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { doiMatKhauMau, napDuLieuMau } from "./du-lieu-mau";

/** Một phiên đăng nhập: ai (sub) và phiên nào (sid). */
export type Phien = { sub: string; sid: string };
export type Hoi = <R = Record<string, unknown>>(sql: string, thamSo?: unknown[]) => Promise<R[]>;

/** Một database: chạy một việc trong một giao dịch, `mo` là các lệnh đặt quyền ở đầu giao dịch. */
type Csdl = { giaoDich: <T>(mo: string, viec: (hoi: Hoi, chayNhieu: (sql: string) => Promise<unknown>) => Promise<T>) => Promise<T> };

// Giữ một kết nối duy nhất, kể cả khi Next nạp lại mã lúc phát triển
const chung = globalThis as unknown as { csdl?: Promise<Csdl> };
/** Vercel cho đặt chữ đứng trước tên biến khi nối database, ví dụ STORAGE_POSTGRES_URL, nên tìm cả các tên đó. */
const diaChi = process.env.POSTGRES_URL || process.env.DATABASE_URL || Object.entries(process.env).find(([k, v]) => v && /_(POSTGRES|DATABASE)_URL$/.test(k) && /^postgres(ql)?:/.test(v))?.[1];

/** Trên máy: PostgreSQL chạy ngay trong app, dữ liệu nằm ở thư mục .du-lieu. */
async function moTrenMay(): Promise<Csdl> {
  const [{ PGlite }, { unaccent }, { fuzzystrmatch }] = await Promise.all([
    import("@electric-sql/pglite"), import("@electric-sql/pglite/contrib/unaccent"), import("@electric-sql/pglite/contrib/fuzzystrmatch"),
  ]);
  const thuMuc = process.env.THU_MUC_DU_LIEU ?? join(/* turbopackIgnore: true */ process.cwd(), ".du-lieu");
  mkdirSync(thuMuc, { recursive: true });
  const db = await PGlite.create({ dataDir: join(thuMuc, "csdl-2"), extensions: { unaccent, fuzzystrmatch } });
  return {
    giaoDich: (mo, viec) => db.transaction(async (tx) => {
      if (mo) await tx.exec(mo);
      return viec(async (sql, ts) => (await tx.query(sql, ts)).rows as never, (sql) => tx.exec(sql));
    }),
  };
}

/** Trên mạng: Supabase, hoặc bất kỳ PostgreSQL nào từ bản 15. */
async function moTrenMang(url: string): Promise<Csdl> {
  const { Pool } = await import("pg");
  const u = new URL(url);
  const trongMay = ["localhost", "127.0.0.1"].includes(u.hostname);
  u.search = "";
  // Supabase dùng chứng chỉ riêng nên kết nối được mã hóa mà không đối chiếu nơi cấp, giống sslmode=require
  const ho = new Pool({ connectionString: u.href, ssl: trongMay ? false : { rejectUnauthorized: false }, max: 4, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 15_000 });
  ho.on("error", (e) => console.error("Mất kết nối database", e.message));
  return {
    giaoDich: async (mo, viec) => {
      const c = await ho.connect();
      let hong: Error | undefined;
      try {
        await c.query(`begin;${mo}`);
        const kq = await viec(async (sql, ts) => (await c.query(sql, ts)).rows as never, (sql) => c.query(sql));
        await c.query("commit");
        return kq;
      } catch (e) {
        await c.query("rollback").catch((x: Error) => (hong = x));
        throw e;
      } finally {
        c.release(hong);
      }
    },
  };
}

const SQL = join(process.cwd(), "sql");
const doc = (f: string) => readFileSync(join(SQL, f), "utf8");
/** Các bản cập nhật cấu trúc trong sql/cap-nhat, mỗi file một bản, xếp theo số ở đầu tên. Bản đã đưa lên mạng thì không sửa nữa, cần đổi gì thì thêm file mới. */
const dsCapNhat = () => readdirSync(join(SQL, "cap-nhat")).filter((f) => /^\d{3}_\w+\.sql$/.test(f)).sort();

type Chay = (sql: string) => Promise<unknown>;
/** Chạy những bản database này chưa có. Người gọi giữ khóa để hai máy chủ không cùng làm. */
async function capNhat(hoi: Hoi, chay: Chay) {
  await chay("create table if not exists rieng.cap_nhat(ten text primary key, luc timestamptz not null default now())");
  const co = new Set((await hoi<{ ten: string }>("select ten from rieng.cap_nhat")).map((x) => x.ten));
  for (const f of dsCapNhat().filter((f) => !co.has(f))) {
    await chay(doc(`cap-nhat/${f}`));
    await hoi("insert into rieng.cap_nhat(ten) values($1)", [f]);
  }
}
/** Đưa database đang chạy lên bản mới. Hỏng thì hủy cả lần đó, app vẫn chạy với database cũ và lần khởi động sau thử lại. */
async function capNhatDangChay(db: Csdl) {
  // Bản xem thử của Vercel dùng chung database với app thật, nên chỉ app thật mới được đổi cấu trúc
  if (process.env.VERCEL && process.env.VERCEL_ENV !== "production") return;
  try {
    const du = await db.giaoDich("", async (hoi) => {
      if (!(await hoi<{ co: boolean }>("select to_regclass('rieng.cap_nhat') is not null co"))[0].co) return false;
      const co = new Set((await hoi<{ ten: string }>("select ten from rieng.cap_nhat")).map((x) => x.ten));
      return dsCapNhat().every((f) => co.has(f));
    });
    if (du) return;
    await db.giaoDich("set local lock_timeout='10s'", async (hoi, chay) => {
      await hoi("select pg_advisory_xact_lock(20261229)");
      await capNhat(hoi, chay);
    });
  } catch (e) {
    console.error(`Chưa cập nhật được cấu trúc database`, e);
  }
}

/** Lần chạy đầu: tạo bảng, quyền và dữ liệu mẫu. Nhiều máy chủ cùng khởi động thì chỉ một nơi làm, nơi khác chờ. */
async function mo(): Promise<Csdl> {
  if (!diaChi && process.env.VERCEL) throw new Error("CHUA_NOI_DATABASE");
  const db = await (diaChi ? moTrenMang(diaChi) : moTrenMay());
  await db.giaoDich("", async (hoi, chay) => {
    const daCo = async () => (await hoi<{ co: boolean }>("select to_regclass('rieng.khoa') is not null co"))[0].co;
    if (await daCo()) return doiMatKhauMau(hoi);
    await hoi("select pg_advisory_xact_lock(20261229)");
    if (await daCo()) return;
    if (!process.env.MAT_KHAU_MAU) throw new Error("CHUA_DAT_MAT_KHAU_MAU");
    const [{ co }] = await hoi<{ co: boolean }>("select exists(select 1 from information_schema.schemata where schema_name='auth') co");
    if (!co) await chay(doc("01_gia_lap_supabase.sql"));
    await chay(doc("00_rieng.sql"));
    await chay(doc("02_luoc_do.sql"));
    await capNhat(hoi, chay);
    await hoi("insert into rieng.khoa values('phien',$1)", [randomBytes(32).toString("hex")]);
    await napDuLieuMau(hoi);
    await chay(doc("cap-nhat/011_tai_lieu_mau_cho_phong.sql"));   // cần có người và phòng mẫu nên chạy lại sau khi nạp
  });
  await capNhatDangChay(db);
  return db;
}

function layCsdl() {
  chung.csdl ??= mo().catch((e) => {
    chung.csdl = undefined;
    throw e;
  });
  return chung.csdl;
}

const laMa = /^[0-9a-f-]{36}$/i;
async function giaoDich<T>(vaiTro: "authenticated" | "service_role", phien: Phien | null, viec: (hoi: Hoi) => Promise<T>) {
  const db = await layCsdl();
  if (phien && !(laMa.test(phien.sub) && laMa.test(phien.sid))) throw new Error("HET_PHIEN");
  const thongTin = phien ? JSON.stringify({ sub: phien.sub, session_id: phien.sid }) : "{}";
  return db.giaoDich(
    `select set_config('request.jwt.claims','${thongTin}',true); set local timezone='Asia/Ho_Chi_Minh'; set local role ${vaiTro}`, viec);
}

/** Hỏi cơ sở dữ liệu bằng quyền của người đang đăng nhập. Mọi trang và mọi thao tác của người dùng đều đi qua đây. */
export const voiPhien = <T>(phien: Phien, viec: (hoi: Hoi) => Promise<T>) => giaoDich("authenticated", phien, viec);

/** Quyền của máy chủ, bỏ qua chính sách từng dòng. Chỉ dùng cho đăng nhập, mật khẩu, kho file và dữ liệu mẫu. */
export const voiMayChu = <T>(viec: (hoi: Hoi) => Promise<T>) => giaoDich("service_role", null, viec);
