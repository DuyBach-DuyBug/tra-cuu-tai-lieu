// Mở một database trống với đúng các file SQL của app. Mặc định chạy ngay trong máy, đặt KIEM_POSTGRES để thử trên PostgreSQL thật.
import fs from 'node:fs';
export const doc=f=>fs.readFileSync(new URL('../../sql/'+f,import.meta.url),'utf8');
export let dong=async()=>{};
async function mo(){
  const url=process.env.KIEM_POSTGRES;
  if(!url){
    const [{PGlite},{unaccent},{fuzzystrmatch}]=await Promise.all([import('@electric-sql/pglite'),import('@electric-sql/pglite/contrib/unaccent'),import('@electric-sql/pglite/contrib/fuzzystrmatch')]);
    return new PGlite({extensions:{unaccent,fuzzystrmatch}});
  }
  // Mỗi file kiểm thử dùng một database riêng, tạo mới rồi bỏ đi
  const {default:pg}=await import('pg');pg.types.setTypeParser(20,Number);
  const ten=`kiem_${process.pid}`,u=new URL(url),goc=new pg.Client(url);await goc.connect();await goc.query('select pg_advisory_lock(1)');await goc.query(`create database ${ten}`);u.pathname='/'+ten;
  const c=new pg.Client(u.href);await c.connect();
  dong=async()=>{await c.end();await goc.query(`drop database ${ten}`);await goc.end()};
  return {exec:q=>c.query(q),query:(q,t)=>c.query(q,t),nha:()=>goc.query('select pg_advisory_unlock(1)')};   // vai trò dùng chung cả máy chủ nên tạo lần lượt
}
export const db=await mo();
for(const f of ['01_gia_lap_supabase.sql','00_rieng.sql','02_luoc_do.sql']) await db.exec(doc(f));
for(const f of fs.readdirSync(new URL('../../sql/cap-nhat/',import.meta.url)).filter(f=>f.endsWith('.sql')&&f<(process.env.TRUOC_BAN??'999')).sort()) await db.exec(doc('cap-nhat/'+f));   // TRUOC_BAN: dừng trước bản đó, để thử cập nhật một database đã có dữ liệu
await db.nha?.();
