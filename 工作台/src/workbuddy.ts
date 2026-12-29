// 真实执行器适配层：WorkBuddy 官方独立 CLI（@tencent-ai/codebuddy-code）
// 用独立 Node 22 启动，清空宿主继承的 CODEBUDDY_* 环境变量，禁用工具，纯文本任务，--output-format json 回读 result 事件。
// 认证失败与成功退出码都为 0，因此必须检查 result 事件的 is_error 与文本内容。
import { spawnSync } from "node:child_process";
import { existsSync as has } from "node:fs";
import { dirname } from "node:path";
import { job } from "./core.js";
import { parseDeliverables, prepareTask, writeResult } from "./executor.js";
import type { Space } from "./workspace.js";

const NODE_DEFAULT =
  "C:\\Users\\Administrator\\.workbuddy\\binaries\\node\\versions\\22.23.4-6\\node.exe";
const CLI_DEFAULT =
  "D:\\tool\\NodeJs\\node_global\\node_modules\\@tencent-ai\\codebuddy-code\\bin\\codebuddy";
function requireWorkBuddySafety(): void { throw Error("WorkBuddy 后台调用已暂停：桌面端登录隔离尚未验证"); }
export type WorkBuddyOptions = {
  node?: string;
  cli?: string;
  timeoutMs?: number;
  cwd?: string;
};
export type WorkBuddyRun = {
  task: string;
  state: string;
  executor: "workbuddy";
  sessionId: string | null;
  durationMs: number;
  files: string[];
  coverPlaceholder: false;
};

function cleanEnv(nodeBin: string) {
  const sys = process.env.SystemRoot || "C:\\Windows";
  return {
    SystemRoot: sys,
    windir: sys,
    TEMP: process.env.TEMP || "C:\\Users\\Administrator\\AppData\\Local\\Temp",
    TMP: process.env.TMP || process.env.TEMP || "C:\\Users\\Administrator\\AppData\\Local\\Temp",
    USERPROFILE: process.env.USERPROFILE || "C:\\Users\\Administrator",
    APPDATA: process.env.APPDATA || "C:\\Users\\Administrator\\AppData\\Roaming",
    LOCALAPPDATA: process.env.LOCALAPPDATA || "C:\\Users\\Administrator\\AppData\\Local",
    HOME: process.env.HOME || process.env.USERPROFILE || "C:\\Users\\Administrator",
    PATH: [dirname(nodeBin), sys + "\\System32", sys].join(";"),
    CODEBUDDY_SKIP_GIT_BASH_CHECK: "1",
  };
}

export function parseResultEvent(stdout: string) {
  const a = stdout.indexOf("[");
  if (a < 0) throw Error("WorkBuddy CLI 没有返回事件：" + stdout.slice(0, 300));
  let events: unknown;
  try {
    events = JSON.parse(stdout.slice(a));
  } catch {
    throw Error("WorkBuddy CLI 输出无法解析：" + stdout.slice(a, a + 300));
  }
  const list = Array.isArray(events) ? events : [events];
  const res = list.find(
    (e) => e && typeof e === "object" && (e as Record<string, unknown>).type === "result",
  ) as Record<string, unknown> | undefined;
  if (!res) throw Error("WorkBuddy CLI 未返回 result 事件：" + stdout.slice(-300));
  const text = typeof res.result === "string" ? res.result : "";
  if (res.is_error !== false || !text.trim())
    throw Error("WorkBuddy CLI 未成功完成：" + (text || "未登录或执行失败").slice(0, 300));
  return {
    text,
    sessionId: typeof res.session_id === "string" ? res.session_id : null,
    durationMs: typeof res.duration_ms === "number" ? res.duration_ms : 0,
    numTurns: typeof res.num_turns === "number" ? res.num_turns : null,
  };
}

export function runWorkBuddyTask(
  s: Space,
  id: string,
  options: WorkBuddyOptions = {},
): WorkBuddyRun {
  const { prompt } = prepareTask(s, id, "workbuddy");
  requireWorkBuddySafety();
  const node = options.node || process.env.YE17_WB_NODE || NODE_DEFAULT;
  const cli = options.cli || process.env.YE17_WB_CLI || CLI_DEFAULT;
  if (!has(node)) throw Error("未找到 Node 22：" + node);
  if (!has(cli)) throw Error("未找到 WorkBuddy CLI：" + cli);
  const started = Date.now();
  const r = spawnSync(
    node,
    [cli, "-p", prompt, "--tools", "", "--output-format", "json"],
    {
      cwd: options.cwd || s.root,
      encoding: "utf8",
      timeout: options.timeoutMs ?? 180000,
      maxBuffer: 16 * 1024 * 1024,
      windowsHide: true,
      env: cleanEnv(node),
    },
  );
  const wallMs = Date.now() - started;
  const stdout = String(r.stdout || ""),
    stderr = String(r.stderr || "");
  if (r.error) throw Error("启动 WorkBuddy CLI 失败：" + r.error.message);
  if (r.status !== 0 && !stdout.trim())
    throw Error(`WorkBuddy CLI 退出码 ${r.status}：` + (stderr || stdout).slice(-400));
  let res: ReturnType<typeof parseResultEvent>;
  try {
    res = parseResultEvent(stdout);
  } catch (e) {
    const detail = (e as Error).message + (stderr ? "；stderr：" + stderr.trim().slice(-300) : "");
    if (/Authentication required/i.test(stdout + stderr))
      throw Error("WorkBuddy CLI 尚未登录：请先在配置页点“授权登录”完成浏览器授权（" + detail + "）");
    throw Error(detail);
  }
  const files = parseDeliverables(res.text);
  const durationMs = res.durationMs || wallMs;
  const written = writeResult(
    s,
    id,
    {
      label: "WorkBuddy CLI",
      detail: "WorkBuddy 官方 CLI（--tools 空，纯文本任务，--output-format json 回读 result 事件）",
      sessionId: res.sessionId,
      durationMs,
      exitCode: r.status,
      raw: res.text,
    },
    files,
    {
      executor: "workbuddy",
      sessionId: res.sessionId,
      numTurns: res.numTurns,
      wallMs,
    },
  );
  return {
    task: id,
    state: job(s, id).state,
    executor: "workbuddy",
    sessionId: res.sessionId,
    durationMs,
    files: written,
    coverPlaceholder: false,
  };
}
