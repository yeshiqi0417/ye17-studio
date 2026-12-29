// 发布准备：只做本机登记与发布包组装（写文件快照），不登录平台、不自动上传或代发。
import { existsSync as has, readFileSync as read, writeFileSync as write, unlinkSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { platforms, sections } from "../contracts/index.js";
import { confirmedVersion, work } from "./core.js";
import { digest, ensure, type Space } from "./workspace.js";

export type Draft = {
  title: string; body: string; summary: string; tags: string; pinned: string; link: string;
  version: string; checked: boolean; at: string;
};
export type Video = { path: string; version: string; at: string };
export type Published = { platform: string; url: string; version: string; at: string };
export type PackageChannel = Pick<Draft, "title" | "body" | "summary" | "tags" | "pinned" | "link"> & { platform: string };
export type ReleasePackage = {
  id: string; number: number; version: string; at: string; channels: PackageChannel[];
  video: { path: string; version: string } | null; files: { name: string; sha256: string }[];
};
type State = { drafts: Record<string, Draft>; video: Video | null; records: Published[]; packages: ReleasePackage[] };
const key = (s: string) => {
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(s)) throw Error("编号无效");
  return s;
};
const now = () => new Date().toISOString();
function tx<T>(s: Space, f: () => T) {
  s.db.exec("BEGIN IMMEDIATE");
  try { const r = f(); s.db.exec("COMMIT"); return r; } catch (e) { s.db.exec("ROLLBACK"); throw e; }
}
function load(s: Space, id: string): State {
  const r = s.db.prepare("SELECT body FROM releases WHERE work=?").get(key(id));
  const raw = r ? JSON.parse(String(r.body)) : {};
  return { drafts: raw.drafts || {}, video: raw.video || null, records: raw.records || [], packages: raw.packages || [] };
}
function save(s: Space, id: string, st: State) {
  const r = s.db.prepare("UPDATE releases SET body=? WHERE work=?").run(JSON.stringify(st), key(id));
  if (!r.changes) s.db.prepare("INSERT INTO releases(work,body) VALUES(?,?)").run(key(id), JSON.stringify(st));
}
function str(v: unknown, name: string, max: number, required: boolean) {
  if (v === undefined || v === null) v = "";
  if (typeof v !== "string") throw Error(name + "格式无效");
  const t = v.trim();
  if (required && !t) throw Error("请填写" + name);
  if (t.length > max) throw Error(name + "不能超过 " + max + " 字");
  return t;
}
function platformOf(v: unknown) {
  const p = str(v, "平台", 10, true);
  if (!(platforms as readonly string[]).includes(p)) throw Error("不支持的平台");
  return p;
}
function firstTitle(md: string) {
  for (const line of md.split(/\r?\n/)) {
    const t = line.replace(/^\s*(?:[-*#>]+|\d+[.、)])\s*/, "").trim();
    if (t) return t.slice(0, 200);
  }
  return "";
}
function freshVersion(s: Space, id: string) {
  const { w, version } = confirmedVersion(s, id);
  const read2 = (name: string) => {
    const rel = Object.keys(version.files).find((p) => p.split("/").at(-1) === name);
    if (!rel) throw Error("定稿版本缺少 " + name);
    const text = read(join(s.root, rel), "utf8");
    if (digest(read(join(s.root, rel))) !== version.files[rel]) throw Error("版本文件已被修改，无法验收");
    return text;
  };
  return { w, version, titleText: read2("标题.md"), bodyText: read2("文案.md") };
}
function virtualDraft(f: ReturnType<typeof freshVersion>, platform: string): Draft {
  return {
    title: firstTitle(f.titleText), body: f.bodyText.trim(), summary: "", tags: "", pinned: "", link: "",
    version: f.version.id, checked: false, at: "",
  };
}
export function getRelease(s: Space, workId: string) {
  const w = work(s, workId), st = load(s, workId);
  let fresh: ReturnType<typeof freshVersion> | null = null, confirmError: string | null = null;
  if (w.confirmed) { try { fresh = freshVersion(s, workId); } catch (e) { confirmError = e instanceof Error ? e.message : String(e); } }
  else confirmError = "尚未本人定稿";
  const confirmed = w.confirmed;
  const drafts: Record<string, (Draft & { stale: boolean; virtual: boolean }) | null> = {};
  const missing: Record<string, string> = {};
  for (const p of platforms) {
    const stored = st.drafts[p];
    let d: (Draft & { stale: boolean; virtual: boolean }) | null = null;
    if (stored) d = { ...stored, stale: stored.version !== confirmed, virtual: false };
    else if (fresh) d = { ...virtualDraft(fresh, p), stale: false, virtual: true };
    drafts[p] = d;
    missing[p] = !confirmed ? "待定稿" : confirmError ? "版本需重新核对" : !d || d.stale ? "版本待复核" : !d.title.trim() || !d.body.trim() ? "缺文案" : !d.checked ? "待核对" : "已核对";
  }
  const ready = !!fresh && !confirmError && platforms.every((p) => missing[p] === "已核对");
  return {
    work: { id: w.id, title: w.title }, confirmed, current: !!fresh && !confirmError, confirmError,
    platforms: [...platforms], drafts, video: st.video, records: st.records, packages: st.packages, ready, missing,
  };
}
export function saveDraft(s: Space, workId: string, platformRaw: unknown, patch: Record<string, unknown>) {
  const platform = platformOf(platformRaw), f = freshVersion(s, workId);
  const title = str(patch.title, "标题", 200, true);
  const body = str(patch.body, "正文", 20000, true);
  const summary = str(patch.summary, "摘要", 2000, false);
  const tags = str(patch.tags, "标签", 1000, false);
  const pinned = str(patch.pinned, "置顶评论", 1000, false);
  const link = str(patch.link, "相关链接", 1000, false);
  if (link && !/^https?:\/\/\S+$/i.test(link)) throw Error("相关链接需以 http:// 或 https:// 开头");
  return tx(s, () => {
    const st = load(s, workId);
    const d: Draft = { title, body, summary, tags, pinned, link, version: f.version.id, checked: false, at: now() };
    st.drafts[platform] = d;
    save(s, workId, st);
    return { ...d, stale: false, virtual: false };
  });
}
export function setChecked(s: Space, workId: string, platformRaw: unknown, checked: unknown) {
  const platform = platformOf(platformRaw), f = freshVersion(s, workId);
  return tx(s, () => {
    const st = load(s, workId), d = st.drafts[platform];
    if (!d || d.version !== f.version.id) throw Error("请先保存本平台材料再核对");
    if (!d.title.trim() || !d.body.trim()) throw Error("文案不完整，不能核对");
    st.drafts[platform] = { ...d, checked: checked === true, at: now() };
    save(s, workId, st);
    return st.drafts[platform]!;
  });
}
export function registerVideo(s: Space, workId: string, pathRaw: unknown) {
  const f = freshVersion(s, workId);
  const path = str(pathRaw, "成片文件名或路径", 300, true);
  if (/[\r\n\t]/.test(path)) throw Error("成片路径格式无效");
  return tx(s, () => {
    const st = load(s, workId);
    if (st.video && st.video.path === path && st.video.version === f.version.id) throw Error("该成片已登记");
    st.video = { path, version: f.version.id, at: now() };
    for (const p of Object.keys(st.drafts)) st.drafts[p] = { ...st.drafts[p]!, checked: false };
    save(s, workId, st);
    return st.video;
  });
}
export function recordPublished(s: Space, workId: string, platformRaw: unknown, urlRaw: unknown) {
  const platform = platformOf(platformRaw), f = freshVersion(s, workId);
  const url = str(urlRaw, "发布链接", 500, true);
  if (/[\r\n\t]/.test(url)) throw Error("发布链接格式无效");
  return tx(s, () => {
    const st = load(s, workId);
    const rec: Published = { platform, url, version: f.version.id, at: now() };
    st.records.push(rec);
    save(s, workId, st);
    return rec;
  });
}
function packageMarkdown(pkg: ReleasePackage, title: string) {
  const lines = [
    `# 发布包 ${pkg.number} · ${title}`, "",
    `- 定稿版本：${pkg.version}`,
    `- 组装时间：${pkg.at}`,
    `- 成片：${pkg.video ? pkg.video.path : "尚未登记"}`,
    "- 说明：本发布包仅在本机组装保存，未向任何平台上传或发布；发布由本人手动完成并登记链接。", "",
  ];
  for (const c of pkg.channels) {
    lines.push(`## ${c.platform}`, "", `- 标题：${c.title}`);
    if (c.summary) lines.push(`- 摘要：${c.summary}`);
    lines.push("", "正文：", "", c.body, "");
    if (c.tags) lines.push(`- 标签：${c.tags}`);
    if (c.pinned) lines.push(`- 置顶评论：${c.pinned}`);
    if (c.link) lines.push(`- 相关链接：${c.link}`);
    lines.push("");
  }
  return lines.join("\n");
}
export function assemblePackage(s: Space, workId: string) {
  const f = freshVersion(s, workId);
  return tx(s, () => {
    const st = load(s, workId);
    const lacking: string[] = [];
    const channels: PackageChannel[] = [];
    for (const p of platforms) {
      const d = st.drafts[p];
      if (!d || d.version !== f.version.id || !d.title.trim() || !d.body.trim() || !d.checked) { lacking.push(p); continue; }
      channels.push({ platform: p, title: d.title, body: d.body, summary: d.summary, tags: d.tags, pinned: d.pinned, link: d.link });
    }
    if (lacking.length) throw Error("请先核对五个平台材料：" + lacking.join("、"));
    const number = st.packages.length + 1, at = now(), id = randomUUID();
    const coverRel = Object.keys(f.version.files).find((p) => p.split("/").at(-1) === "封面.png")!;
    const pkg: ReleasePackage = {
      id, number, version: f.version.id, at, channels,
      video: st.video && st.video.version === f.version.id ? { path: st.video.path, version: st.video.version } : null,
      files: [],
    };
    const dir = ensure(s.root, `作品/${key(workId)}/${sections[5]}`);
    const base = `发布包-${number}`, md = packageMarkdown(pkg, f.w.title);
    pkg.files = [{ name: `${base}.md`, sha256: digest(Buffer.from(md, "utf8")) }, { name: "封面.png", sha256: f.version.files[coverRel]! }];
    const jsonPath = join(dir, base + ".json"), mdPath = join(dir, base + ".md");
    if (has(jsonPath) || has(mdPath)) throw Error("发布包文件已存在，请核对工作区后再组装");
    write(jsonPath, JSON.stringify(pkg, null, 2), { flag: "wx", encoding: "utf8" });
    try { write(mdPath, md, { flag: "wx", encoding: "utf8" }); } catch (e) { try { unlinkSync(jsonPath); } catch {} throw e; }
    st.packages.push(pkg);
    try { save(s, key(workId), st); } catch (e) { try { unlinkSync(jsonPath); unlinkSync(mdPath); } catch {} throw e; }
    return pkg;
  });
}
