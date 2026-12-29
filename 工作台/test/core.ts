import test from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  mkdtempSync,
  writeFileSync as write,
  readFileSync as read,
  rmSync,
  readdirSync,
  mkdirSync,
} from "node:fs";
import { init, summary, register, type Space } from "../src/workspace.js";
import {
  draft,
  create,
  job,
  work,
  dispatch,
  collect,
  confirm,
  checkPack,
  review,
  intent,
  folder,
  authorizeExternal,
  fail,
} from "../src/core.js";
import { runHarnessTask } from "../src/harness.js";
import { runWorkBuddyTask, parseResultEvent } from "../src/workbuddy.js";
import { runCodexTask, parseCodexEvents } from "../src/codex.js";
import { skill, note, image, receipt } from "../fixtures/sample.js";
import {
  selectSkill,
  externalAllowed,
  sections,
  platforms,
} from "../contracts/index.js";
function run(name: string, f: (s: Space, w: string) => void) {
  test(name, () => {
    const root = mkdtempSync(join(tmpdir(), "creator-m0-"));
    const s = init(root);
    try {
      f(s, create(s, "虚构教程", "原稿内容"));
    } finally {
      if (s.db.isOpen) s.db.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
}
function decide(s: Space, id: string, pass = true) {
  const version = collect(s, id);
  review(s, {
    task: id,
    version,
    pass,
    reviewer: "测试",
    reason: pass ? "结构通过" : "需重写",
    evidence: ["口播稿.md"],
  });
  return version;
}
run("W01 退回、重做、验收、定稿、五平台材料", (s, w) => {
  dispatch(s, w, "a", skill);
  receipt(s, "a");
  decide(s, "a", false);
  assert.equal(job(s, "a").state, "退回");
  assert.equal(dispatch(s, w, "b", skill).attempt, 2);
  receipt(s, "b");
  const version = decide(s, "b");
  confirm(s, w, version);
  const p = join(s.root, "作品", w, sections[5]!);
  for (const site of platforms) {
    assert.throws(() => checkPack(s, w, version));
    write(
      join(p, site + ".json"),
      JSON.stringify({
        version,
        title: "样例",
        body: "说明",
        cover: "样图.png",
      }),
    );
    write(join(p, "样图.png"), image);
  }
  assert.equal(checkPack(s, w, version), "材料齐备，待成片");
  intent(s, w, note(1, "修改"));
  assert.throws(() => checkPack(s, w, version), /重新定稿/);
});
run("N01 预约不牵连其他作品", (s, w) => {
  intent(s, w, note(1, "预约"));
  assert.throws(() => dispatch(s, w, "a", skill), /等待/);
  dispatch(s, create(s, "第二件", "输入"), "b", skill);
  intent(s, w, note(2, "继续"));
  dispatch(s, w, "a", skill);
});
run("N02 插话后迟到的旧稿不能覆盖新版", (s, w) => {
  dispatch(s, w, "old", skill);
  intent(s, w, note(1, "修改"));
  dispatch(s, w, "new", skill);
  receipt(s, "new");
  const v = decide(s, "new");
  receipt(s, "old");
  assert.throws(() => decide(s, "old"), /过期/);
  assert.equal(work(s, w).current, v);
});
run("N03 改开头标记镜头、时长和发布包", (s, w) =>
  assert.deepEqual(intent(s, w, note(1, "修改")), [
    "口播",
    "镜头",
    "时长",
    "发布包",
  ]),
);
run("N04 只改封面", (s, w) =>
  assert.deepEqual(intent(s, w, note(1, "修改", "改背景", "封面")), [
    "封面",
    "发布包",
  ]),
);
run("N05 锁定和本人解除", (s, w) => {
  intent(s, w, note(1, "锁定"));
  assert.throws(() => intent(s, w, note(2, "修改")));
  assert.throws(() => intent(s, w, { ...note(2, "解锁"), actor: "AI" }));
  intent(s, w, note(2, "解锁"));
  intent(s, w, note(3, "修改"));
});
run("S01 一句话起步，空白隔离，重复初始化", (s, w) => {
  const b = init(join(s.root, "独立测试"));
  try {
    assert.notEqual(b.id, s.id);
    assert.equal(summary(b).works, 0);
    assert.throws(() => work(b, w));
  } finally {
    b.db.close();
  }
  const a = init(s.root);
  try {
    assert.equal(a.id, s.id);
    assert.equal(work(a, w).level, "L2");
  } finally {
    a.db.close();
  }
});
run("S02 原稿保留，外改不覆盖", (s, w) => {
  dispatch(s, w, "a", skill);
  receipt(s, "a");
  const v = collect(s, "a");
  assert.equal(read(draft(s, w), "utf8"), "原稿内容");
  write(draft(s, w), "人工修改");
  assert.throws(() => decide(s, "a"), /过期/);
  assert.equal(collect(s, "a"), v);
  assert.equal(read(draft(s, w), "utf8"), "人工修改");
});
run("S03 媒体按内容去重，不复制原片", (s, w) => {
  const p = draft(s, w);
  assert.equal(register(s, p), register(s, p));
  assert.equal(summary(s).media, 1);
  assert.equal(readdirSync(join(s.root, "媒体库/原片")).length, 0);
});
run("S04 缺材料等待，补拍去重", (s) => {
  const w = create(s, "演练", "输入", ["录屏", "录屏"]);
  assert.deepEqual(work(s, w).missing, ["录屏"]);
  assert.throws(() => dispatch(s, w, "a", skill));
});
run("S05 锁句必须出现在口播中", (s, w) => {
  intent(s, w, note(1, "锁定"));
  dispatch(s, w, "a", skill);
  receipt(s, "a", "被改写了");
  assert.throws(() => collect(s, "a"), /锁句/);
  receipt(s, "a");
  decide(s, "a");
});
run("重启回收、任务与回执去重", (s, w) => {
  const t = dispatch(s, w, "a", skill);
  receipt(s, "a");
  s.db.close();
  const a = init(s.root);
  try {
    assert.deepEqual(dispatch(a, w, "a", skill), t);
    assert.equal(collect(a, "a"), collect(a, "a"));
    assert.equal(summary(a).versions, 1);
    assert.equal(summary(a).costs, 1);
    assert.throws(() => a.db.exec("DELETE FROM events"), /append only/);
  } finally {
    a.db.close();
  }
});
run("私密内容与未知费用默认拦截", (s, w) => {
  assert.equal(externalAllowed("仅本人", true, 1, 2), false);
  assert.equal(externalAllowed("可公开", true, null, 2), false);
  assert.equal(externalAllowed("可公开", true, 3, 2), false);
  intent(s, w, { ...note(1, "修改", "不外传"), privacy: "仅本人" });
  dispatch(s, w, "a", skill);
  assert.ok(
    !read(join(folder(s, "a"), "task.json"), "utf8").includes("不外传"),
  );
  receipt(s, "a", "不外传");
  assert.throws(() => collect(s, "a"), /私密/);
});
run("技能升级不兼容回退，运行中记录不变", (s, w) => {
  dispatch(s, w, "a", skill);
  const next = { ...skill, version: "2" };
  assert.equal(
    selectSkill({ ...next, compatible: false }, skill).skill.version,
    "1",
  );
  assert.equal(selectSkill(next, skill).skill.version, "2");
  assert.equal(job(s, "a").task.skill.version, "1");
});
run("缺文件或提示词冒充图片不通过", (s, w) => {
  dispatch(s, w, "a", skill);
  assert.throws(() => collect(s, "a"));
  receipt(s, "a");
  write(join(folder(s, "a"), "out/封面.png"), "提示词");
  assert.throws(() => collect(s, "a"), /封面/);
  assert.equal(summary(s).versions, 0);
});
run("初次加两轮返工后停止", (s, w) => {
  for (const id of ["a", "b", "c"]) {
    dispatch(s, w, id, skill);
    receipt(s, id);
    decide(s, id, false);
  }
  assert.throws(() => dispatch(s, w, "d", skill), /停止/);
});
run("拒绝覆盖未标记的已有目录", (s) => {
  const d = join(s.root, "外部");
  mkdirSync(d);
  write(join(d, "保留.md"), "保留");
  assert.throws(() => init(d), /非空/);
  assert.deepEqual(readdirSync(d), ["保留.md"]);
});
import { supply } from "../src/core.js";
import { locate } from "../src/media.js";
run("补拍登记、时间码定位、恢复任务", (s, w) => {
  const id = create(s, "补拍", "输入", ["屏幕"]);
  const media = register(s, draft(s, w));
  assert.throws(() => supply(s, id, "屏幕", "unknown"));
  assert.throws(() => locate(s, media, 200, 100));
  assert.equal(locate(s, media, 100, 200).startMs, 100);
  supply(s, id, "屏幕", media);
  dispatch(s, id, "after", skill);
  write(draft(s, w), "外部覆盖");
  assert.throws(() => locate(s, media, 0, 100), /变化/);
});
run("验收后改动历史文件，禁止定稿", (s, w) => {
  dispatch(s, w, "a", skill);
  receipt(s, "a");
  const v = decide(s, "a");
  write(
    join(s.root, "作品", w, sections[0]!, "历史版本", v, "标题.md"),
    "改动",
  );
  assert.throws(() => confirm(s, w, v), /版本已被修改/);
});
run("H01 Harness 任务需外发授权，未授权不启动执行端", (s, w) => {
  assert.equal(work(s, w).allowExternal, false);
  dispatch(s, w, "h", skill, "harness");
  assert.equal(job(s, "h").task.executor, "harness");
  assert.throws(() => runHarnessTask(s, "h"), /未开启外发授权/);
  assert.equal(authorizeExternal(s, w, true), true);
  assert.equal(work(s, w).allowExternal, true);
});
run("H02 WorkBuddy 任务记录执行器，未授权同样拒绝启动", (s, w) => {
  dispatch(s, w, "wb", skill, "workbuddy");
  assert.equal(job(s, "wb").task.executor, "workbuddy");
  assert.throws(() => runWorkBuddyTask(s, "wb"), /未开启外发授权/);
});
run("H03 WorkBuddy 回读按 result 事件判断，不看退出码", () => {
  const ok = parseResultEvent(
    JSON.stringify([
      { type: "system" },
      { type: "result", is_error: false, result: "内容", session_id: "s1", num_turns: 2 },
    ]),
  );
  assert.equal(ok.text, "内容");
  assert.equal(ok.sessionId, "s1");
  assert.throws(
    () => parseResultEvent(JSON.stringify([{ type: "result", is_error: true, result: "" }])),
    /未成功完成/,
  );
  assert.throws(() => parseResultEvent("Authentication required"), /没有返回事件/);
});
run("H04 Codex 任务未授权拒绝，事件流回读不认退出码", (s, w) => {
  dispatch(s, w, "cx", skill, "codex");
  assert.equal(job(s, "cx").task.executor, "codex");
  assert.throws(() => runCodexTask(s, "cx"), /未开启外发授权/);
  const ok = parseCodexEvents(
    [
      JSON.stringify({ type: "thread.started", thread_id: "t1" }),
      JSON.stringify({ type: "item.completed", item: { type: "agent_message", text: "答复" } }),
      JSON.stringify({ type: "turn.completed", usage: { input_tokens: 1 } }),
    ].join("\n"),
  );
  assert.equal(ok.text, "答复");
  assert.equal(ok.sessionId, "t1");
  assert.throws(
    () => parseCodexEvents(JSON.stringify({ type: "turn.failed", error: { message: "配额不足" } })),
    /配额不足/,
  );
  assert.throws(
    () => parseCodexEvents(JSON.stringify({ type: "item.completed", item: { type: "agent_message", text: "x" } })),
    /turn.completed/,
  );
});

test("H05 执行端失败：任务标记为失败、不产生候选版本，且不能再次采集", () => {
  const root = mkdtempSync(join(tmpdir(), "creator-m0-"));
  const s = init(root);
  try {
    const w = create(s, "失败用例", "原稿内容足够长，用来测试执行失败路径。");
    authorizeExternal(s, w, true);
    dispatch(s, w, "fail-1", skill, "harness");
    assert.equal(fail(s, "fail-1", "模拟执行端报错"), "失败");
    assert.equal(job(s, "fail-1").state, "失败");
    assert.equal(job(s, "fail-1").version, null);
    assert.throws(() => collect(s, "fail-1"), /任务已结束/);
    assert.throws(() => fail(s, "fail-1", "重复标记"), /不在执行中/);
  } finally {
    s.db.close();
    rmSync(root, { recursive: true, force: true });
  }
});
