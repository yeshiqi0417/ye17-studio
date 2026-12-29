import {
  readFileSync as read,
  writeFileSync as write,
  existsSync as has,
  lstatSync,
} from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { digest, ensure, fileHash, type Space } from "./workspace.js";
import {
  sections,
  transitions,
  l2,
  platforms,
  affected,
  type Work,
  type Stage,
  type Intent,
  type Task,
  type State,
  type Review,
  type Version,
  type Binding,
} from "../contracts/index.js";
type RecordWork = Work & {
  stage: Stage;
  notes: Intent[];
  missing: string[];
  confirmed: string | null;
};
const json = JSON.stringify;
const key = (s: string) => {
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(s)) throw Error("非法编号");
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
function event(s: Space, w: string, k: string, p: unknown) {
  s.db
    .prepare("INSERT INTO events(work,kind,body) VALUES(?,?,?)")
    .run(w, k, json(p));
}
export function work(s: Space, id: string): RecordWork {
  const r = s.db.prepare("SELECT body FROM works WHERE id=?").get(key(id));
  if (!r) throw Error("无此作品");
  return JSON.parse(String(r.body));
}
function save(s: Space, w: RecordWork) {
  s.db.prepare("UPDATE works SET body=? WHERE id=?").run(json(w), w.id);
}
export const draft = (s: Space, id: string) =>
  join(s.root, "作品", key(id), sections[0]!, "原稿.md");
export function create(
  s: Space,
  title: string,
  source: string,
  missing: string[] = [],
) {
  const id = randomUUID();
  const w: RecordWork = {
    id,
    title,
    goal: "准备文案与视觉材料",
    level: "L2",
    budgetFen: 0,
    allowExternal: false,
    revision: 1,
    current: null,
    confirmed: null,
    notes: [],
    missing: [...new Set(missing)],
    stage: {
      id: "L2",
      work: id,
      needs: [],
      waiting: false,
      locked: [],
      required: l2,
    },
  };
  for (const part of sections)
    ensure(s.root, "作品/" + id + "/" + part + "/历史版本");
  write(draft(s, id), source, { flag: "wx" });
  tx(s, () => {
    s.db.prepare("INSERT INTO works VALUES(?,?)").run(id, json(w));
    event(s, id, "创建", { title });
  });
  return id;
}
// 外发授权：由本人显式开启后，执行端才允许把作品内容发给外部模型
export function authorizeExternal(s: Space, id: string, allow = true) {
  return tx(s, () => {
    const w = work(s, id);
    w.allowExternal = allow;
    save(s, w);
    event(s, id, "外发授权", { allow });
    return w.allowExternal;
  });
}

export function intent(s: Space, id: string, item: Intent) {
  return tx(s, () => {
    const w = work(s, id),
      st = w.stage;
    if (w.notes.some((n) => n.id === item.id)) return [];
    if (item.order <= (w.notes.at(-1)?.order ?? 0)) throw Error("过期意见");
    if (item.action === "解锁" && item.actor !== "本人")
      throw Error("只能本人解锁");
    if (
      item.action === "修改" &&
      w.notes.some(
        (n) =>
          n.action === "锁定" &&
          st.locked.includes(n.id) &&
          (n.scope === item.scope ||
            n.scope === "整篇" ||
            item.scope === "整篇"),
      )
    )
      throw Error("先确认解锁");
    if (item.action === "预约" || item.action === "继续")
      st.waiting = item.action === "预约";
    if (item.action === "锁定") {
      if (!item.original.trim()) throw Error("缺原句");
      st.locked.push(item.id);
    }
    if (item.action === "解锁")
      st.locked = st.locked.filter(
        (k) => !w.notes.some((n) => n.id === k && n.scope === item.scope),
      );
    w.notes.push(item);
    w.revision++;
    if (item.action === "修改" || item.action === "锁定") w.confirmed = null;
    save(s, w);
    event(s, id, "意见", item);
    return affected(item.scope);
  });
}
export function job(s: Space, id: string) {
  const r = s.db.prepare("SELECT * FROM tasks WHERE id=?").get(key(id));
  if (!r) throw Error("任务不存在");
  return {
    state: r.state as State,
    task: JSON.parse(String(r.body)) as Task,
    version: r.version as string | null,
  };
}
function move(s: Space, id: string, next: State) {
  const { task, state } = job(s, id);
  if (!(transitions[state] as readonly string[]).includes(next))
    throw Error("非法转换");
  s.db.prepare("UPDATE tasks SET state=? WHERE id=?").run(next, id);
  event(s, task.work, next, { id });
}
export const folder = (s: Space, id: string) =>
  join(s.root, ".local", "tasks", key(id));
export function dispatch(
  s: Space,
  workId: string,
  id: string,
  skill: Binding,
  executor: "manual" | "fixture" | "harness" | "workbuddy" | "codex" = "manual",
) {
  return tx(s, () => {
    const w = work(s, workId);
    if (s.db.prepare("SELECT id FROM tasks WHERE id=?").get(key(id))) {
      const old = job(s, id).task;
      if (old.work !== w.id) throw Error("编号冲突");
      return old;
    }
    if (!skill.compatible || skill.mode !== "本地")
      throw Error("仅允许兼容的本机技能");
    if (w.stage.waiting || w.missing.length) throw Error("等待补充");
    const inputHash = fileHash(draft(s, w.id));
    const attempt =
      1 +
      Number(
        s.db
          .prepare(
            "SELECT count(*) n FROM tasks WHERE work=? AND state='退回' AND json_extract(body,'$.revision')=?",
          )
          .get(w.id, w.revision)!.n,
      );
    if (attempt > 3) throw Error("停止自动返工");
    const t: Task = {
      id,
      work: w.id,
      stage: w.stage.id,
      parent: w.current,
      inputHash,
      revision: w.revision,
      attempt,
      executor,
      budgetFen: 0,
      skill,
      required: l2,
      output: "out",
      constraints: w.notes
        .filter(
          (n) =>
            n.action === "锁定" &&
            w.stage.locked.includes(n.id) &&
            n.privacy === "可公开",
        )
        .map((n) => n.original),
    };
    const dir = ensure(s.root, ".local/tasks/" + id);
    ensure(dir, "out");
    const file = join(dir, "task.json");
    if (has(file)) {
      if (read(file, "utf8") !== json(t)) throw Error("残留包需核对");
    } else write(file, json(t), { flag: "wx" });
    s.db
      .prepare("INSERT INTO tasks VALUES(?,?,'排队',?,NULL)")
      .run(id, w.id, json(t));
    event(s, w.id, "排队", { id });
    move(s, id, "执行中");
    return t;
  });
}
// 执行端失败：把执行中的任务记为失败并保留原因；不产出候选版本，不影响作品当前版本
export function fail(s: Space, id: string, reason: string) {
  return tx(s, () => {
    const { task, state } = job(s, id);
    if (state !== "执行中") throw Error("任务不在执行中：" + state);
    move(s, id, "失败");
    event(s, task.work, "失败", { id, reason: String(reason).slice(0, 500) });
    return "失败";
  });
}
function checked(p: string) {
  const st = lstatSync(p);
  if (!st.isFile() || st.isSymbolicLink() || st.size > 32 * 1024 * 1024)
    throw Error("产物异常");
  const bytes = read(p);
  if (!bytes.length) throw Error("空文件");
  return bytes;
}
export function validate(files: Record<string, Buffer>, locked: string[] = []) {
  for (const name of l2) {
    const b = files[name];
    if (!b || !b.toString().trim()) throw Error("缺产物 " + name);
  }
  const img = files["封面.png"]!;
  if (
    img.length < 45 ||
    img.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a" ||
    img.toString("ascii", 12, 16) !== "IHDR" ||
    !img.readUInt32BE(16) ||
    !img.readUInt32BE(20) ||
    !img.includes(Buffer.from("IEND"))
  )
    throw Error("封面格式不符");
  for (const text of locked)
    if (!files["口播稿.md"]!.toString().includes(text)) throw Error("锁句丢失");
}
export function collect(s: Space, id: string) {
  return tx(s, () => {
    const { task: t, version, state } = job(s, id);
    if (version) return version;
    if (state !== "执行中") throw Error("任务已结束");
    const dir = ensure(s.root, ".local/tasks/" + id),
      out = ensure(dir, "out");
    const result = JSON.parse(checked(join(dir, "result.json")).toString());
    if (
      result.task !== id ||
      result.hash !== t.inputHash ||
      result.revision !== t.revision ||
      result.ok !== true
    )
      throw Error("回执不符");
    checked(join(dir, "log.md"));
    const files = Object.fromEntries(l2.map((n) => [n, checked(join(out, n))]));
    const w = work(s, t.work);
    validate(files, t.constraints);
    for (const n of w.notes)
      if (
        n.privacy !== "可公开" &&
        n.original &&
        Object.values(files).some((b) => b.includes(n.original))
      )
        throw Error("疑似私密原话");
    move(s, id, "已返回");
    const v: Version = {
      id: randomUUID(),
      parent: t.parent,
      inputHash: t.inputHash,
      task: id,
      work: w.id,
      created: new Date().toISOString(),
      skill: t.skill,
      files: {},
    };
    for (const [name, bytes] of Object.entries(files)) {
      const part = name.endsWith(".png") ? sections[4] : sections[0];
      const base = "作品/" + w.id + "/" + part + "/历史版本/" + v.id;
      write(join(ensure(s.root, base), name), bytes, { flag: "wx" });
      v.files[base + "/" + name] = digest(bytes);
    }
    write(
      join(ensure(s.root, ".local/versions/" + v.id), "manifest.json"),
      json(v),
      { flag: "wx" },
    );
    s.db.prepare("INSERT INTO versions VALUES(?,?,?)").run(v.id, id, json(v));
    s.db.prepare("UPDATE tasks SET version=? WHERE id=?").run(v.id, id);
    s.db.prepare("INSERT INTO costs VALUES(?,?,?,?)").run(id, null, null, null);
    move(s, id, "待验收");
    return v.id;
  });
}
function verify(s: Space, v: string) {
  const data = String(
    s.db.prepare("SELECT body FROM versions WHERE id=?").get(v)?.body,
  );
  if (
    checked(
      join(s.root, ".local/versions", key(v), "manifest.json"),
    ).toString() !== data
  )
    throw Error("清单变化");
  const version: Version = JSON.parse(data);
  for (const [p, hash] of Object.entries(version.files))
    if (digest(checked(join(s.root, p))) !== hash) throw Error("版本已被修改");
  return version;
}
function stale(s: Space, w: RecordWork, t: Task) {
  return w.revision !== t.revision || fileHash(draft(s, w.id)) !== t.inputHash;
}
export function review(s: Space, r: Review) {
  return tx(s, () => {
    const { task: t, version } = job(s, r.task),
      w = work(s, t.work);
    if (
      !version ||
      version !== r.version ||
      !r.reason.trim() ||
      !r.evidence.length
    )
      throw Error("缺验收依据");
    if (r.pass) {
      if (stale(s, w, t) || t.parent !== w.current) throw Error("过期候选");
      verify(s, version);
      w.current = version;
      w.confirmed = null;
      save(s, w);
    }
    move(s, t.id, r.pass ? "通过" : "退回");
    event(s, w.id, "验收", r);
  });
}
export function confirm(s: Space, id: string, version: string) {
  tx(s, () => {
    const w = work(s, id);
    if (
      w.current !== version ||
      stale(s, w, job(s, verify(s, version).task).task)
    )
      throw Error("版本已过期");
    w.confirmed = version;
    save(s, w);
    event(s, id, "本人定稿", { version });
  });
}
export function checkPack(s: Space, id: string, version: string) {
  const w = work(s, id);
  if (
    w.confirmed !== version ||
    stale(s, w, job(s, verify(s, version).task).task)
  )
    throw Error("请重新定稿");
  const base = join(s.root, "作品", id, sections[5]!);
  for (const p of platforms) {
    const entry = JSON.parse(checked(join(base, p + ".json")).toString());
    if (
      entry.version !== version ||
      !entry.title?.trim() ||
      !entry.body?.trim() ||
      !entry.cover?.match(/^[^./\\:]+\.png$/)
    )
      throw Error("平台资料缺失");
    if (
      !checked(join(base, entry.cover))
        .subarray(0, 8)
        .equals(Buffer.from("89504e470d0a1a0a", "hex"))
    )
      throw Error("封面异常");
  }
  return "材料齐备，待成片";
}
export function supply(s: Space, id: string, missing: string, mediaId: string) {
  tx(s, () => {
    const w = work(s, id);
    if (
      !w.missing.includes(missing) ||
      !s.db.prepare("SELECT id FROM media WHERE id=?").get(mediaId)
    )
      throw Error("补充项或媒体不存在");
    w.missing = w.missing.filter((n) => n !== missing);
    w.revision++;
    w.confirmed = null;
    save(s, w);
    event(s, id, "补充素材", { missing, mediaId });
  });
}
