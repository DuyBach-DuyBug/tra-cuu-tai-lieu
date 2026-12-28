import "server-only";
import { type DefaultTreeAdapterTypes as T, parseFragment } from "parse5";

// Chữ người dùng soạn trong app. Chỉ giữ đúng các thẻ mà thanh định dạng tạo ra, mọi thứ khác bị bỏ, nên không chèn được mã vào trang.
const GIU = new Set(["p", "h3", "h4", "ul", "ol", "li", "b", "i", "u", "a", "br", "table", "tr", "td", "th", "img"]);
const DOI: Record<string, string> = { div: "p", strong: "b", em: "i", h1: "h3", h2: "h3", h5: "h4", h6: "h4", tbody: "", thead: "", tfoot: "", span: "", font: "" };
const BO_CA_TRONG = new Set(["script", "style", "template", "iframe", "object", "svg", "math", "noscript", "title", "textarea", "select", "button"]);
const thoat = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
export const LINK_HOP_LE = /^(https?:\/\/|mailto:|tel:|\/(?!\/))/i;
export const ANH_HOP_LE = /^data:image\/(png|jpeg);base64,[a-z0-9+/=]+$/i;

export type Nut = T.ChildNode;
export const laThe = (n: Nut): n is T.Element => "tagName" in n;
export const docChu = (html: string) => parseFragment(html).childNodes;
export const thuocTinh = (n: T.Element, ten: string) => n.attrs.find((a) => a.name === ten)?.value ?? "";

function viet(ds: Nut[]): string {
  return ds.map((n) => {
    if (n.nodeName === "#text") return thoat((n as T.TextNode).value);
    if (!laThe(n) || BO_CA_TRONG.has(n.tagName)) return "";
    const the = DOI[n.tagName] ?? n.tagName;
    const trong = viet(n.childNodes);
    if (!the || !GIU.has(the)) return trong;
    if (the === "br") return "<br>";
    if (the === "img") {
      const src = thuocTinh(n, "src");
      return ANH_HOP_LE.test(src) ? `<img src="${src}" alt="${thoat(thuocTinh(n, "alt"))}">` : "";
    }
    if (the === "a") {
      const href = thuocTinh(n, "href").trim();
      return LINK_HOP_LE.test(href) ? `<a href="${thoat(href)}">${trong}</a>` : trong;
    }
    const giua = /text-align:\s*center/i.test(thuocTinh(n, "style")) || thuocTinh(n, "align") === "center";
    return `<${the}${giua ? ' style="text-align:center"' : ""}>${trong}</${the}>`;
  }).join("");
}
export const lamSach = (html: string) => viet(docChu(html.replaceAll("\0", "")));

const KHOI = new Set(["p", "h3", "h4", "li", "tr", "td", "th", "br", "table", "ul", "ol"]);
/** Chữ thuần, để tìm trong nội dung. */
export function chuThuan(html: string) {
  const di = (ds: Nut[]): string => ds.map((n) => (n.nodeName === "#text" ? (n as T.TextNode).value : laThe(n) ? (KHOI.has(n.tagName) ? ` ${di(n.childNodes)} ` : di(n.childNodes)) : "")).join("");
  return di(docChu(html)).replace(/\s+/g, " ").trim();
}
