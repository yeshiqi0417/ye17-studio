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
import { init, summary, register, fileHash, type Space } from "../src/workspace.js";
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
  editVersion,
  editSource,
} from "../src/core.js";
import {
  addSource,
  listSources,
  removeSource,
  addMaterial,
  listMaterials,
  updateMaterial,
  removeMaterial,
  saveCombo,
  listCombos,
  removeCombo,
} from "../src/collect.js";
import {
  getRelease,
  saveDraft,
  setChecked,
  registerVideo,
  recordPublished,
  assemblePackage,
} from "../src/release.js";
import { runHarnessTask } from "../src/harness.js";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { prepareTask } from "../src/executor.js";
import { invokeRole } from "../src/roles.js";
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
run("人工编辑创建候选并保留历史，旧页面与跨作品不能覆盖", (s, w) => {
  dispatch(s, w, "edit-base", skill);
  receipt(s, "edit-base");
  const base = collect(s, "edit-base");
  const before = work(s, w), hash = fileHash(draft(s, w));
  const result = editVersion(s, w, base, "文案.md", "本人修改的新内容", before.revision, hash, null);
  assert.equal(job(s, result.task).state, "待验收");
  assert.equal(job(s, result.task).task.sourceVersion, base);
  assert.ok(job(s, result.task).task.affected?.includes("口播稿"));
  const manifest = JSON.parse(String(s.db.prepare("SELECT body FROM versions WHERE id=?").get(base)!.body));
  const original = Object.keys(manifest.files).find(p=>p.endsWith("文案.md"))!;
  assert.equal(read(join(s.root, original),"utf8"), "演练");
  assert.throws(()=>editVersion(s,w,base,"文案.md","旧页面修改",before.revision,hash,null),/已变化/);
  const other=create(s,"另一条","原稿");
  assert.throws(()=>editVersion(s,other,base,"文案.md","跨作品",work(s,other).revision,fileHash(draft(s,other)),null),/不属于/);
  review(s,{task:result.task,version:result.version,pass:true,reviewer:"本人",reason:"已检查关联项",evidence:["文案.md"]});
  assert.equal(work(s,w).current,result.version);
});
run("人工编辑拒绝外部修改、历史损坏与移除锁句", (s,w) => {
  intent(s,w,{...note(1,"锁定","原句","整篇"),privacy:"可公开"});
  dispatch(s,w,"locked-base",skill);receipt(s,"locked-base");const base=collect(s,"locked-base");
  const rev=work(s,w).revision, hash=fileHash(draft(s,w));
  assert.throws(()=>editVersion(s,w,base,"口播稿.md","删除了那句",rev,hash,null),/锁定原句/);
  write(draft(s,w),"外部修改");
  assert.throws(()=>editVersion(s,w,base,"文案.md","修改",rev,hash,null),/已变化/);
  const manifest=JSON.parse(String(s.db.prepare("SELECT body FROM versions WHERE id=?").get(base)!.body));
  const file=Object.keys(manifest.files).find(p=>p.endsWith("文案.md"))!;write(join(s.root,file),"破坏历史");
  assert.throws(()=>editVersion(s,w,base,"文案.md","修改",rev,fileHash(draft(s,w)),null),/版本已被修改/);
});
run("页面原稿修订保留历史并隔离旧页面与其他作品", (s,w) => {
  const other=create(s,"另一条","独立原稿");
  const originalPath=draft(s,w), previous=read(originalPath,'utf8'), rev=work(s,w).revision, hash=fileHash(originalPath);
  dispatch(s,w,'before-edit',skill);
  const changed=editSource(s,w,'新的原稿内容',rev,hash,null);
  assert.equal(read(originalPath,'utf8'),previous);
  assert.equal(read(draft(s,w),'utf8'),'新的原稿内容');
  assert.equal(work(s,w).revision,changed.revision);
  assert.throws(()=>editSource(s,w,'旧页面覆盖',rev,hash,null),/已变化/);
  assert.equal(read(draft(s,other),'utf8'),'独立原稿');
  receipt(s,'before-edit');const candidate=collect(s,'before-edit');
  assert.throws(()=>review(s,{task:'before-edit',version:candidate,pass:true,reason:'过期',reviewer:'本人',evidence:['文案.md']}),/过期候选/);
  const currentRev=work(s,w).revision,currentHash=fileHash(draft(s,w));write(draft(s,w),'外部改动');
  assert.throws(()=>editSource(s,w,'页面旧内容',currentRev,currentHash,null),/已变化/);
  assert.equal(read(draft(s,w),'utf8'),'外部改动');
});
run("编辑期间其他窗口通过版本时不得覆盖新决定", (s,w) => {
  dispatch(s,w,'another-review',skill);receipt(s,'another-review');const v=collect(s,'another-review');
  const revision=work(s,w).revision,hash=fileHash(draft(s,w));
  review(s,{task:'another-review',version:v,pass:true,reviewer:'本人',reason:'已检查',evidence:['文案.md']});
  assert.equal(work(s,w).revision,revision);
  assert.throws(()=>editVersion(s,w,v,'文案.md','旧窗口稿件',revision,hash,null),/已变化/);
  assert.throws(()=>editSource(s,w,'旧窗口原稿',revision,hash,null),/已变化/);
  assert.equal(work(s,w).current,v);
});
run("H01 Harness 任务需外发授权，未授权不启动执行端", (s, w) => {
  assert.equal(work(s, w).allowExternal, false);
  dispatch(s, w, "h", skill, "harness");
  assert.equal(job(s, "h").task.executor, "harness");
  assert.throws(() => runHarnessTask(s, "h"), /未开启外发授权/);
  assert.equal(authorizeExternal(s, w, true), true);
  assert.equal(work(s, w).allowExternal, true);
});
run("退回意见在派单时固定，并拒绝已变化的原稿", (s, w) => {
  dispatch(s, w, "first", skill);
  receipt(s, "first");
  const version = collect(s, "first");
  review(s, { task: "first", version, pass: false, reviewer: "本人", reason: "语气更自然", evidence: ["口播稿.md"] });
  authorizeExternal(s, w, true);
  dispatch(s, w, "second", skill, "harness");
  assert.match(prepareTask(s, "second", "harness").prompt, /语气更自然/);
  write(draft(s, w), "派单后发生修改");
  assert.throws(() => prepareTask(s, "second", "harness"), /已变化/);
});
run("公开意见快照、撤回和逐条解锁不影响其他作品", (s, w) => {
  const other = create(s, "另一条", "另一条原稿");
  intent(s, w, { ...note(1, "修改", "把语气放轻", "开头"), privacy: "可公开" });
  intent(s, w, { ...note(2, "锁定", "保留结尾", "结尾"), privacy: "可公开" });
  intent(s, w, { ...note(3, "锁定", "保留中段", "中段"), privacy: "可公开" });
  authorizeExternal(s, w, true);
  dispatch(s, w, "snapshot", skill, "harness");
  assert.deepEqual(job(s, "snapshot").task.instructions, ["把语气放轻"]);
  assert.match(prepareTask(s, "snapshot", "harness").prompt, /把语气放轻/);
  intent(s, w, { ...note(4, "撤回", "", "整篇"), targetId: "n1" });
  intent(s, w, { ...note(5, "解锁", "", "结尾"), targetId: "n2" });
  assert.deepEqual(work(s, w).stage.locked, ["n3"]);
  assert.throws(() => prepareTask(s, "snapshot", "harness"), /已变化/);
  assert.equal(work(s, other).notes.length, 0);
  dispatch(s, w, "new-snapshot", skill, "harness");
  assert.deepEqual(job(s, "new-snapshot").task.instructions, []);
  assert.deepEqual(job(s, "new-snapshot").task.constraints, ["保留中段"]);
});
run("锁句后仍可记录补充要求，生成结果仍必须保留锁句", (s, w) => {
  intent(s, w, { ...note(1, "锁定", "原句", "整篇"), privacy: "可公开" });
  intent(s, w, { ...note(2, "修改", "语气自然", "补充要求"), privacy: "可公开" });
  dispatch(s, w, "locked-instruction", skill, "harness");
  assert.deepEqual(job(s, "locked-instruction").task.instructions, ["语气自然"]);
  receipt(s, "locked-instruction", "没有保留指定文字");
  assert.throws(() => collect(s, "locked-instruction"), /锁句丢失/);
});
run("仅本人意见不发送外部执行端，撤回不改历史任务快照", (s, w) => {
  intent(s, w, { ...note(1, "修改", "公开要求", "补充要求"), privacy: "可公开" });
  intent(s, w, { ...note(2, "修改", "私下说明", "补充要求"), privacy: "仅本人" });
  authorizeExternal(s, w, true);
  dispatch(s, w, "privacy-snapshot", skill, "harness");
  const prompt = prepareTask(s, "privacy-snapshot", "harness").prompt;
  assert.match(prompt, /公开要求/);
  assert.doesNotMatch(prompt, /私下说明/);
  intent(s, w, { ...note(3, "撤回", "", "整篇"), targetId: "n1" });
  assert.deepEqual(job(s, "privacy-snapshot").task.instructions, ["公开要求"]);
  assert.throws(() => prepareTask(s, "privacy-snapshot", "harness"), /已变化/);
});
run("原稿含仅本人原句时拒绝外发", (s, w) => {
  write(draft(s, w), "原稿包含保密片段，只允许本机处理。");
  intent(s, w, { ...note(1, "锁定", "保密片段", "整篇"), privacy: "仅本人" });
  authorizeExternal(s, w, true);
  dispatch(s, w, "private-source", skill, "harness");
  assert.throws(() => prepareTask(s, "private-source", "harness"), /包含仅本人资料/);
});
run("协作链总管失败时停止，保留原因且不产生候选", (s, w) => {
  authorizeExternal(s, w, true);
  dispatch(s, w, "chain-stop", skill, "harness");
  const runner = fileURLToPath(new URL("../src/chain-runner.js", import.meta.url));
  const result = spawnSync(process.execPath, [runner, s.root, "chain-stop"], {
    env: { ...process.env, YE17_CODEX_BIN: join(s.root, "missing-codex.exe") },
    encoding: "utf8", timeout: 15000, windowsHide: true,
  });
  assert.notEqual(result.status, 0);
  assert.equal(job(s, "chain-stop").state, "失败");
  const chain = JSON.parse(read(join(folder(s, "chain-stop"), "chain.json"), "utf8"));
  assert.equal(chain.steps[0].state, "失败");
  assert.equal(chain.steps[1].state, "等待");
  assert.equal(chain.steps[2].state, "等待");
  assert.equal(job(s, "chain-stop").version, null);
});
run("H02 WorkBuddy 任务记录执行器，未授权同样拒绝启动", (s, w) => {
  dispatch(s, w, "wb", skill, "workbuddy");
  assert.equal(job(s, "wb").task.executor, "workbuddy");
  assert.throws(() => runWorkBuddyTask(s, "wb"), /未开启外发授权/);
});
run("WorkBuddy 直接调用与协作角色均受停用保护", (s, w) => {
  dispatch(s, w, "wb-paused", skill, "workbuddy");
  authorizeExternal(s, w, true);
  assert.throws(() => runWorkBuddyTask(s, "wb-paused"), /后台调用已暂停/);
  assert.throws(() => invokeRole("workbuddy", "测试", s.root), /后台调用已暂停/);
  assert.equal(job(s, "wb-paused").state, "执行中");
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

// ===== 采集来源、素材组合、发布准备 =====
function confirmed(s: Space, w: string) {
  dispatch(s, w, "fx-1", skill, "fixture");
  receipt(s, "fx-1");
  const version = collect(s, "fx-1");
  review(s, { task: "fx-1", version, pass: true, reason: "验收", reviewer: "本人", evidence: ["测试"] });
  confirm(s, w, version);
  return version;
}
run("S01 采集来源只做本机登记并校验输入", (s) => {
  assert.throws(() => addSource(s, { title: " " }), /请填写来源标题/);
  assert.throws(() => addSource(s, { title: "标题", url: "javascript:alert(1)" }), /http/);
  assert.throws(() => addSource(s, { title: "标题", platform: "不存在的平台" }), /不支持的平台/);
  const a = addSource(s, { title: "一条讲构图的视频", url: "https://example.com/v/1", platform: "抖音", note: "先删杂物" });
  const b = addSource(s, { title: "公众号长文" });
  assert.equal(b.platform, "其他");
  assert.equal(listSources(s).length, 2);
  assert.equal(listSources(s)[0]!.id, b.id);
  assert.throws(() => removeSource(s, "missing"), /不存在/);
  removeSource(s, a.id);
  assert.equal(listSources(s).length, 1);
});
run("S06 分享口令文本可整段粘贴：提取链接、识别平台、自动标题", (s) => {
  const share = "4.82 PxS:/ H@V.Lj :2pm 01/25 vibe知识大赏｜手把手教你设计专属个人IP形象！ # vibe知识大赏 # IP设计 # 角色设计 # ai教程 # 抖音精选app  https://v.douyin.com/KL6xNr-8hLA/ 复制此链接，打开Dou音搜索，直接观看视频！";
  const a = addSource(s, { url: share });
  assert.equal(a.url, "https://v.douyin.com/KL6xNr-8hLA/");
  assert.equal(a.platform, "抖音");
  assert.equal(a.title, "vibe知识大赏｜手把手教你设计专属个人IP形象！");
  const b = addSource(s, { title: "短链带口令尾缀", url: "https://v.douyin.com/abc123/3.05/" });
  assert.equal(b.url, "https://v.douyin.com/abc123/");
  assert.equal(b.platform, "抖音");
  const c = addSource(s, { title: "小红书链接", url: "https://www.xiaohongshu.com/explore/123" });
  assert.equal(c.platform, "小红书");
  const e = addSource(s, { title: "中文夹链接", url: "看看这个 https://v.douyin.com/abcDEF/ 复制打开抖音" });
  assert.equal(e.url, "https://v.douyin.com/abcDEF/");
  const d = addSource(s, { title: "未知站点", url: "https://example.com/x" });
  assert.equal(d.platform, "其他");
  assert.throws(() => addSource(s, { title: "x", url: "只有文字没有链接" }), /未找到链接/);
  assert.throws(() => addSource(s, { url: "只有文字没有链接" }), /未找到链接/);
  assert.throws(() => addSource(s, {}), /请填写来源标题/);
  assert.throws(() => addSource(s, { url: "https://v.douyin.com/a/" + "b".repeat(600) }), /链接不能超过/);
});
run("M01 素材新建、编辑、删除与来源关联", (s) => {
  const src = addSource(s, { title: "参考来源" });
  assert.throws(() => addMaterial(s, { text: "" }), /请填写素材内容/);
  assert.throws(() => addMaterial(s, { text: "内容", kind: "不存在" }), /不支持/);
  assert.throws(() => addMaterial(s, { text: "内容", sourceId: "missing" }), /来源不存在/);
  const m = addMaterial(s, { text: "先留白再放主体", kind: "方法", note: "拍摄时用", sourceId: src.id });
  assert.equal(m.kind, "方法");
  assert.equal(listMaterials(s)[0]!.sourceId, src.id);
  const up = updateMaterial(s, m.id, { text: "先留白，再放主体", note: "改了备注" });
  assert.equal(up.text, "先留白，再放主体");
  assert.equal(up.sourceId, src.id);
  assert.throws(() => updateMaterial(s, m.id, { text: "" }), /请填写素材内容/);
  removeSource(s, src.id);
  assert.equal(listMaterials(s).length, 1, "删除来源不应连带删除素材");
  removeMaterial(s, m.id);
  assert.equal(listMaterials(s).length, 0);
  assert.throws(() => removeMaterial(s, m.id), /不存在/);
});
run("M02 素材组合校验与快照不随素材修改而变", (s) => {
  const a = addMaterial(s, { text: "素材甲", kind: "观点" });
  const b = addMaterial(s, { text: "素材乙", kind: "方法" });
  assert.throws(() => saveCombo(s, { materialIds: [], angle: "角度" }), /组合篮为空/);
  assert.throws(() => saveCombo(s, { materialIds: [a.id], angle: " " }), /请填写我的角度/);
  assert.throws(() => saveCombo(s, { materialIds: [a.id, a.id], angle: "角度" }), /重复/);
  assert.throws(() => saveCombo(s, { materialIds: [a.id, "missing"], angle: "角度" }), /不存在/);
  assert.throws(() => saveCombo(s, { materialIds: [a.id], angle: "角度", audience: "x".repeat(201) }), /不能超过/);
  const c = saveCombo(s, { materialIds: [a.id, b.id], angle: "先讲减法", audience: "摄影新手" });
  assert.deepEqual(c.items.map((x) => x.text), ["素材甲", "素材乙"]);
  updateMaterial(s, a.id, { text: "素材甲已修改" });
  removeMaterial(s, b.id);
  const saved = listCombos(s)[0]!;
  assert.deepEqual(saved.items.map((x) => x.text), ["素材甲", "素材乙"], "已保存组合保持快照");
  assert.equal(saved.angle, "先讲减法");
  assert.throws(() => saveCombo(s, { materialIds: [a.id, b.id], angle: "用已删除的素材" }), /不存在/);
  removeCombo(s, c.id);
  assert.equal(listCombos(s).length, 0);
});
run("R01 发布材料只认本人定稿版本", (s, w) => {
  assert.throws(() => saveDraft(s, w, "抖音", { title: "标题", body: "正文" }), /尚未本人定稿/);
  assert.throws(() => registerVideo(s, w, "成片.mp4"), /尚未本人定稿/);
  assert.throws(() => recordPublished(s, w, "抖音", "https://example.com/p/1"), /尚未本人定稿/);
  assert.throws(() => assemblePackage(s, w), /尚未本人定稿/);
  const before = getRelease(s, w);
  assert.equal(before.confirmed, null);
  assert.equal(before.current, false);
  assert.equal(before.ready, false);
  assert.equal(before.missing["抖音"], "待定稿");
  dispatch(s, w, "fx-r", skill, "fixture");
  receipt(s, "fx-r");
  const v = collect(s, "fx-r");
  review(s, { task: "fx-r", version: v, pass: true, reason: "验收", reviewer: "本人", evidence: ["测试"] });
  assert.throws(() => getRelease(s, w) && saveDraft(s, w, "抖音", { title: "标题", body: "正文" }), /尚未本人定稿/, "验收通过但未本人定稿时仍不可发布");
  confirm(s, w, v);
  const r = getRelease(s, w);
  assert.equal(r.current, true);
  assert.equal(r.drafts["抖音"]!.title, "演练", "定稿后自动带入标题草稿");
  assert.equal(r.drafts["抖音"]!.body, "演练", "定稿后自动带入正文草稿");
  assert.equal(r.drafts["抖音"]!.virtual, true);
  assert.equal(r.missing["抖音"], "待核对");
});
run("R02 发布材料保存、核对、发布包组装与快照", (s, w) => {
  const version = confirmed(s, w);
  assert.throws(() => setChecked(s, w, "抖音", true), /请先保存/);
  assert.throws(() => saveDraft(s, w, "不存在", { title: "标题", body: "正文" }), /不支持的平台/);
  assert.throws(() => saveDraft(s, w, "抖音", { title: " ", body: "正文" }), /请填写标题/);
  assert.throws(() => saveDraft(s, w, "抖音", { title: "标题", body: "正文", link: "ftp://x" }), /http/);
  const platforms = ["B站", "抖音", "小红书", "视频号", "公众号"];
  assert.throws(() => assemblePackage(s, w), /请先核对五个平台/);
  for (const p of platforms) {
    const d = saveDraft(s, w, p, { title: p + " 标题", body: p + " 正文\n第二行", summary: p === "公众号" ? "摘要" : "", tags: "#摄影", pinned: "置顶", link: "https://example.com/" + encodeURIComponent(p) });
    assert.equal(d.version, version);
    assert.equal(d.checked, false);
  }
  assert.equal(getRelease(s, w).ready, false);
  for (const p of platforms) setChecked(s, w, p, true);
  assert.equal(getRelease(s, w).ready, true);
  const pkg = assemblePackage(s, w);
  assert.equal(pkg.number, 1);
  assert.equal(pkg.version, version);
  assert.equal(pkg.channels.length, 5);
  assert.equal(pkg.video, null);
  assert.equal(pkg.channels.find((c) => c.platform === "抖音")!.title, "抖音 标题");
  assert.match(pkg.channels.find((c) => c.platform === "公众号")!.summary!, /摘要/);
  const base = join(s.root, "作品", w, sections[5]!);
  const json = JSON.parse(read(join(base, "发布包-1.json"), "utf8"));
  assert.equal(json.channels.length, 5);
  const md = read(join(base, "发布包-1.md"), "utf8");
  assert.match(md, /发布包 1/);
  assert.match(md, /本发布包仅在本机组装保存，未向任何平台上传或发布/);
  assert.match(md, /## 抖音/);
  assert.ok(pkg.files.some((f) => f.name === "发布包-1.md"), "记录快照文件摘要");
  // 手动发布链接登记
  const rec = recordPublished(s, w, "抖音", "https://example.com/published/1");
  assert.equal(rec.version, version);
  assert.equal(getRelease(s, w).records.length, 1);
  assert.throws(() => recordPublished(s, w, "抖音", " "), /请填写发布链接/);
});
run("R03 改稿重核、换片重核与旧发布包快照不变", (s, w) => {
  const version = confirmed(s, w);
  const platforms = ["B站", "抖音", "小红书", "视频号", "公众号"];
  for (const p of platforms) { saveDraft(s, w, p, { title: p + " 旧标题", body: p + " 正文" }); setChecked(s, w, p, true); }
  const pkg1 = assemblePackage(s, w);
  // 改平台文案必须重新保存并重新核对
  saveDraft(s, w, "抖音", { title: "抖音 新标题", body: "抖音 新正文" });
  assert.equal(getRelease(s, w).ready, false);
  assert.throws(() => assemblePackage(s, w), /请先核对五个平台材料：抖音/);
  setChecked(s, w, "抖音", true);
  // 登记成片让全部平台核对失效，并把成片带进发布包
  registerVideo(s, w, "成片-v2.mp4");
  const afterVideo = getRelease(s, w);
  assert.equal(afterVideo.video!.path, "成片-v2.mp4");
  assert.equal(afterVideo.video!.version, version);
  assert.equal(afterVideo.ready, false);
  assert.ok(platforms.every((p) => !afterVideo.drafts[p]!.checked), "登记成片后全部平台需重新核对");
  assert.throws(() => registerVideo(s, w, "成片-v2.mp4"), /已登记/);
  for (const p of platforms) setChecked(s, w, p, true);
  const pkg2 = assemblePackage(s, w);
  assert.equal(pkg2.number, 2);
  assert.equal(pkg2.video!.path, "成片-v2.mp4");
  // 旧发布包快照不被后续修改影响
  const stored = getRelease(s, w).packages.find((p) => p.number === pkg1.number)!;
  assert.equal(stored.channels.find((c) => c.platform === "抖音")!.title, "抖音 旧标题");
  assert.equal(pkg1.channels.find((c) => c.platform === "抖音")!.title, "抖音 旧标题");
  const oldJson = JSON.parse(read(join(s.root, "作品", w, sections[5]!, "发布包-1.json"), "utf8"));
  assert.equal(oldJson.video, null);
});
run("R04 定稿后改原稿或意见会使发布材料失效", (s, w) => {
  confirmed(s, w);
  for (const p of ["B站", "抖音", "小红书", "视频号", "公众号"]) { saveDraft(s, w, p, { title: "标题", body: "正文" }); setChecked(s, w, p, true); }
  assert.equal(getRelease(s, w).ready, true);
  const cur = work(s, w);
  editSource(s, w, "原稿内容\n改动一行", cur.revision, fileHash(draft(s, w)), cur.current);
  assert.equal(work(s, w).confirmed, null);
  assert.throws(() => saveDraft(s, w, "抖音", { title: "标题", body: "正文" }), /尚未本人定稿/);
  assert.throws(() => assemblePackage(s, w), /尚未本人定稿/);
  const r = getRelease(s, w);
  assert.equal(r.current, false);
  assert.equal(r.ready, false);
  assert.equal(r.confirmed, null);
  assert.ok(r.drafts["抖音"]!.stale, "旧草稿标记为版本待复核");
});
