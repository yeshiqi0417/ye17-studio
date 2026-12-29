// 单条任务执行入口：由本地服务或命令行启动，调用真实执行端并采集为待验收版本。
// 用法：node dist/src/task-runner.js --root <工作区目录> --task <任务编号>
// 结果写入任务目录 runner.json（页面轮询读取），失败时把任务标为「失败」并记录原因。
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { collect, fail, folder, job } from "./core.js";
import { init } from "./workspace.js";
import { runHarnessTask } from "./harness.js";
import { runWorkBuddyTask } from "./workbuddy.js";
import { runCodexTask } from "./codex.js";

const args = process.argv.slice(2);
const arg = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const rootArg = arg("--root");
const id = arg("--task");
if (!rootArg || !id) {
  console.error("用法：task-runner --root <工作区目录> --task <任务编号>");
  process.exit(2);
}
const root = resolve(rootArg);
const s = init(root);
const started = Date.now();
const statusFile = join(folder(s, id), "runner.json");
const writeStatus = (st: Record<string, unknown>) =>
  writeFileSync(
    statusFile,
    JSON.stringify({ task: id, pid: process.pid, updatedAt: new Date().toISOString(), ...st }, null, 2),
    "utf8",
  );

let code = 0;
try {
  const { task } = job(s, id);
  writeStatus({ ok: null, executor: task.executor, startedAt: new Date(started).toISOString() });
  const exec = task.executor;
  let run: { sessionId?: string | null; durationMs?: number; files?: string[] };
  if (exec === "harness") run = runHarnessTask(s, id);
  else if (exec === "workbuddy") run = runWorkBuddyTask(s, id);
  else if (exec === "codex") run = runCodexTask(s, id);
  else throw Error("不支持的执行端：" + exec);
  const version = collect(s, id);
  writeStatus({
    ok: true,
    executor: exec,
    version,
    sessionId: run.sessionId ?? null,
    durationMs: run.durationMs ?? Date.now() - started,
    files: run.files ?? [],
    finishedAt: new Date().toISOString(),
  });
  console.log(JSON.stringify({ ok: true, task: id, version, state: job(s, id).state }));
} catch (e) {
  const message = e instanceof Error ? e.message : String(e);
  let executor = "unknown";
  try {
    executor = job(s, id).task.executor;
    if (job(s, id).state === "执行中") fail(s, id, message);
  } catch {}
  try {
    writeStatus({ ok: false, executor, error: message, durationMs: Date.now() - started, finishedAt: new Date().toISOString() });
  } catch {}
  console.error("任务执行失败：" + message);
  code = 1;
} finally {
  s.db.close();
}
process.exit(code);
