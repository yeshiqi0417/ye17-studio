// 采集来源、素材库与素材组合：只在本机工作区登记，不联网抓取、不下载平台内容。
import { randomUUID } from "node:crypto";
import type { Space } from "./workspace.js";

export const SOURCE_PLATFORMS = ["抖音", "小红书", "B站", "视频号", "公众号", "其他"] as const;
export const MATERIAL_KINDS = ["观点", "方法", "案例", "原话", "参考"] as const;

export type Source = { id: string; title: string; url: string; platform: string; note: string; at: string };
export type Material = { id: string; text: string; kind: string; sourceId: string | null; note: string; at: string };
export type ComboItem = { id: string; text: string; kind: string };
export type Combo = { id: string; items: ComboItem[]; audience: string; angle: string; at: string };

const key = (s: string) => {
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(s)) throw Error("编号无效");
  return s;
};
function tx<T>(s: Space, f: () => T) {
  s.db.exec("BEGIN IMMEDIATE");
  try {
    const r = f();
    s.db.exec("COMMIT");
    return r;
  } catch (e) {
    s.db.exec("ROLLBACK");
    throw e;
  }
}
function str(v: unknown, name: string, max: number, required: boolean) {
  if (v === undefined || v === null) v = "";
  if (typeof v !== "string") throw Error(name + "格式无效");
  const t = v.trim();
  if (required && !t) throw Error("请填写" + name);
  if (t.length > max) throw Error(name + "不能超过 " + max + " 字");
  return t;
}
const now = () => new Date().toISOString();
const rows = (s: Space, table: string) =>
  s.db.prepare(`SELECT body, at FROM ${table} ORDER BY rowid DESC`).all().map((r) => ({
    ...JSON.parse(String(r.body)),
    at: String(r.at),
  }));

// 分享文本里只取 ASCII 可见字符组成的链接，避免把后面的中文一起吞进来
const SHARE_URL_RE = /https?:\/\/[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]+/i;
/** 从链接或整段分享口令中取出第一个 http(s) 链接；取不到返回空串。 */
export function extractShareUrl(text: string): string {
  const m = SHARE_URL_RE.exec(text || "");
  if (!m) return "";
  let url = m[0].replace(/[.,;:!?)\]}]+$/, "");
  // 抖音/快手短链偶尔被口令数字尾缀粘在一起（如 /3.05、/7.46），只保留短链本身
  const short = /^(https?:\/\/(?:v\.douyin\.com|v\.kuaishou\.com)\/[A-Za-z0-9_-]+)\/\d+(?:\.\d+)?\/?$/i.exec(url);
  if (short) url = short[1] + "/";
  return url;
}
/** 按域名识别平台；认不出返回空串。 */
export function detectSourcePlatform(url: string): string {
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase().replace(/\.$/, "");
  } catch {
    return "";
  }
  const is = (d: string) => host === d || host.endsWith("." + d);
  if (is("douyin.com") || is("iesdouyin.com")) return "抖音";
  if (is("xiaohongshu.com") || is("xhslink.com")) return "小红书";
  if (is("bilibili.com") || is("b23.tv") || is("bili2233.cn")) return "B站";
  if (host === "mp.weixin.qq.com") return "公众号";
  if (host === "channels.weixin.qq.com") return "视频号";
  return "";
}
/** 标题留空时，从分享口令里截取：去掉口令前缀、链接、话题尾巴和复制提示。 */
export function titleFromShare(text: string): string {
  const t = String(text || "");
  let head = (t.split(/复制此链接|打开(?:Dou音|抖音|小红书|微信)[^#\n]*|直接观看/)[0] ?? t).split(/[#＃]/)[0] ?? t;
  head = head.replace(new RegExp(SHARE_URL_RE.source, "gi"), " ").trim();
  const tokens = head.split(/\s+/);
  while (tokens.length && /^[\x21-\x7e]+$/.test(tokens[0]!)) tokens.shift();
  return tokens.join(" ").replace(/\s+/g, " ").trim().slice(0, 200);
}

export function listSources(s: Space): Source[] {
  return rows(s, "sources") as Source[];
}
export function addSource(s: Space, input: Record<string, unknown>): Source {
  const raw = str(input.url, "链接", 2000, false);
  const url = raw ? extractShareUrl(raw) : "";
  if (raw && !url) throw Error("未找到链接：分享文本或链接里要有 http:// 或 https:// 开头的链接");
  if (url.length > 500) throw Error("链接不能超过 500 字");
  let title = str(input.title, "来源标题", 200, false);
  if (!title && raw) title = titleFromShare(raw);
  if (!title) throw Error("请填写来源标题");
  const platform = str(input.platform, "平台", 20, false) || detectSourcePlatform(url) || "其他";
  if (!(SOURCE_PLATFORMS as readonly string[]).includes(platform)) throw Error("不支持的平台");
  const note = str(input.note, "备注", 2000, false);
  const src: Source = { id: randomUUID(), title, url, platform, note, at: now() };
  tx(s, () => {
    s.db.prepare("INSERT INTO sources(id,body,at) VALUES(?,?,?)").run(src.id, JSON.stringify({ id: src.id, title, url, platform, note }), src.at);
  });
  return src;
}
export function removeSource(s: Space, id: string) {
  key(id);
  const r = s.db.prepare("DELETE FROM sources WHERE id=?").run(id);
  if (!r.changes) throw Error("来源不存在或已删除");
}

export function listMaterials(s: Space): Material[] {
  return rows(s, "materials") as Material[];
}
export function listCombos(s: Space): Combo[] {
  return rows(s, "combos") as Combo[];
}
function getMaterial(s: Space, id: string): Material {
  const r = s.db.prepare("SELECT body, at FROM materials WHERE id=?").get(key(id));
  if (!r) throw Error("素材不存在或已删除");
  return { ...JSON.parse(String(r.body)), at: String(r.at) };
}
export function addMaterial(s: Space, input: Record<string, unknown>): Material {
  const text = str(input.text, "素材内容", 2000, true);
  const kind = str(input.kind, "素材类型", 20, false) || "观点";
  if (!(MATERIAL_KINDS as readonly string[]).includes(kind)) throw Error("不支持的素材类型");
  const note = str(input.note, "备注", 1000, false);
  const sourceId = str(input.sourceId, "来源", 64, false) || null;
  if (sourceId && !s.db.prepare("SELECT id FROM sources WHERE id=?").get(key(sourceId))) throw Error("来源不存在");
  const m: Material = { id: randomUUID(), text, kind, note, sourceId, at: now() };
  tx(s, () => {
    s.db.prepare("INSERT INTO materials(id,body,at) VALUES(?,?,?)").run(m.id, JSON.stringify({ id: m.id, text, kind, note, sourceId }), m.at);
  });
  return m;
}
export function updateMaterial(s: Space, id: string, patch: Record<string, unknown>): Material {
  const cur = getMaterial(s, id);
  const text = patch.text === undefined ? cur.text : str(patch.text, "素材内容", 2000, true);
  const kind = patch.kind === undefined ? cur.kind : str(patch.kind, "素材类型", 20, false);
  if (!(MATERIAL_KINDS as readonly string[]).includes(kind)) throw Error("不支持的素材类型");
  const note = patch.note === undefined ? cur.note : str(patch.note, "备注", 1000, false);
  const next: Material = { ...cur, text, kind, note };
  tx(s, () => {
    s.db.prepare("UPDATE materials SET body=? WHERE id=?").run(JSON.stringify({ id: next.id, text, kind, note, sourceId: cur.sourceId }), cur.id);
  });
  return next;
}
export function removeMaterial(s: Space, id: string) {
  key(id);
  const r = s.db.prepare("DELETE FROM materials WHERE id=?").run(id);
  if (!r.changes) throw Error("素材不存在或已删除");
}
export function saveCombo(s: Space, input: Record<string, unknown>): Combo {
  const ids = Array.isArray(input.materialIds) ? input.materialIds.map(String) : [];
  if (!ids.length) throw Error("组合篮为空，请先加入素材");
  if (ids.length > 50) throw Error("单个组合最多 50 条素材");
  if (new Set(ids).size !== ids.length) throw Error("组合中有重复素材");
  const angle = str(input.angle, "我的角度", 1000, true);
  const audience = str(input.audience, "给谁看", 200, false);
  const items: ComboItem[] = ids.map((id) => {
    const m = getMaterial(s, id);
    return { id: m.id, text: m.text, kind: m.kind };
  });
  const c: Combo = { id: randomUUID(), items, audience, angle, at: now() };
  tx(s, () => {
    s.db.prepare("INSERT INTO combos(id,body,at) VALUES(?,?,?)").run(c.id, JSON.stringify({ id: c.id, items, audience, angle }), c.at);
  });
  return c;
}
export function removeCombo(s: Space, id: string) {
  key(id);
  const r = s.db.prepare("DELETE FROM combos WHERE id=?").run(id);
  if (!r.changes) throw Error("组合不存在或已删除");
}
