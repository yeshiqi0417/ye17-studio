import { DatabaseSync } from "node:sqlite";
import {
  existsSync as has,
  mkdirSync as mkdir,
  readFileSync as read,
  writeFileSync as write,
  readdirSync,
  lstatSync,
  realpathSync,
  openSync,
  closeSync,
  readSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { randomUUID, createHash } from "node:crypto";
export const digest = (s: string | Buffer) =>
  createHash("sha256").update(s).digest("hex");
export function fileHash(path: string) {
  const h = createHash("sha256"),
    fd = openSync(path, "r"),
    b = Buffer.alloc(1024 * 1024);
  try {
    let n;
    while ((n = readSync(fd, b, 0, b.length, null))) h.update(b.subarray(0, n));
    return h.digest("hex");
  } finally {
    closeSync(fd);
  }
}
export const dirs = [
  "00.导航与收件箱",
  "01.来源与对标",
  "02.拆解研究",
  "03.个人素材",
  "04.选题",
  "05.作品",
  "06.创作方法",
  "07.反馈与复盘",
  "90.模板",
];
export const paths = [
  ...dirs.map((d) => "知识库/" + d),
  "媒体库/原片",
  "媒体库/派生文件",
  "媒体库/制作资产",
  "作品",
  "个人技能",
  ".local/tasks",
];
export function ensure(parent: string, relative: string) {
  let p = parent;
  for (const part of relative.split("/")) {
    if (!part || part === "." || part === ".." || /[\\:]/.test(part))
      throw Error("路径无效");
    p = join(p, part);
    if (!has(p)) mkdir(p);
    const stat = lstatSync(p);
    if (stat.isSymbolicLink() || !stat.isDirectory()) throw Error("目录异常");
  }
  return p;
}
export function init(root: string) {
  root = resolve(root);
  if (!has(root)) mkdir(root);
  if (lstatSync(root).isSymbolicLink()) throw Error("拒绝链接工作区");
  const marker = join(root, ".workspace.json");
  if (!has(marker)) {
    if (readdirSync(root).length) throw Error("拒绝覆盖非空目录");
    write(
      marker,
      JSON.stringify({ format: "creator-workspace/1", id: randomUUID() }),
      { flag: "wx" },
    );
  }
  if (lstatSync(marker).isSymbolicLink()) throw Error("标记异常");
  const meta = JSON.parse(read(marker, "utf8"));
  if (meta.format !== "creator-workspace/1" || !meta.id)
    throw Error("工作区格式不符");
  for (const p of paths) ensure(root, p);
  const template = join(root, "知识库/90.模板/作品.md");
  if (!has(template))
    write(
      template,
      "# 作品标题\n\n## 创作目标\n\n## 本人意见\n\n## 素材编号与时间码\n\n## 交付记录\n",
      { flag: "wx" },
    );
  const file = join(root, ".local/state.sqlite");
  if (has(file) && lstatSync(file).isSymbolicLink()) throw Error("数据库异常");
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS identity(id TEXT PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS works(id TEXT PRIMARY KEY,body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tasks(id TEXT PRIMARY KEY,work TEXT REFERENCES works(id),state TEXT NOT NULL,body TEXT NOT NULL,version TEXT);
 CREATE TABLE IF NOT EXISTS versions(id TEXT PRIMARY KEY,task TEXT UNIQUE REFERENCES tasks(id),body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS events(seq INTEGER PRIMARY KEY,work TEXT REFERENCES works(id),kind TEXT,body TEXT,at TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TRIGGER IF NOT EXISTS immutable_update BEFORE UPDATE ON events BEGIN SELECT RAISE(ABORT,'append only'); END;
 CREATE TRIGGER IF NOT EXISTS immutable_delete BEFORE DELETE ON events BEGIN SELECT RAISE(ABORT,'append only'); END;
 CREATE TABLE IF NOT EXISTS media(id TEXT PRIMARY KEY,hash TEXT UNIQUE,location TEXT);
 CREATE TABLE IF NOT EXISTS costs(task TEXT PRIMARY KEY REFERENCES tasks(id),fen INTEGER,tokens INTEGER,ms INTEGER);
 CREATE TABLE IF NOT EXISTS sources(id TEXT PRIMARY KEY,body TEXT NOT NULL,at TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS materials(id TEXT PRIMARY KEY,body TEXT NOT NULL,at TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS combos(id TEXT PRIMARY KEY,body TEXT NOT NULL,at TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS releases(work TEXT PRIMARY KEY REFERENCES works(id),body TEXT NOT NULL);`);
  const old = db.prepare("SELECT id FROM identity").get();
  if (!old) db.prepare("INSERT INTO identity VALUES(?)").run(meta.id);
  else if (old.id !== meta.id) {
    db.close();
    throw Error("工作区与数据库不匹配");
  }
  return { root, db, id: meta.id as string };
}
export type Space = ReturnType<typeof init>;
export function register(s: Space, path: string) {
  const hash = fileHash(path);
  s.db
    .prepare("INSERT OR IGNORE INTO media VALUES(?,?,?)")
    .run(randomUUID(), hash, realpathSync(path));
  return String(
    s.db.prepare("SELECT id FROM media WHERE hash=?").get(hash)!.id,
  );
}
export function summary(s: Space) {
  return Object.fromEntries(
    ["works", "tasks", "versions", "media", "events", "costs"].map((t) => [
      t,
      s.db.prepare("SELECT count(*) n FROM " + t).get()!.n,
    ]),
  );
}
