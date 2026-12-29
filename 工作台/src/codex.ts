// 真实执行器适配层：Codex CLI（exec 非交互，只读沙箱，任务走 stdin，--json 事件流回读）
// 不依赖用户全局 sandbox_mode，始终显式传 --sandbox read-only；成功与否看事件流与最终文本，不只看退出码。
import { spawnSync } from "node:child_process";
import { existsSync as has } from "node:fs";
import { job } from "./core.js";
import { parseDeliverables, prepareTask, writeResult } from "./executor.js";
import type { Space } from "./workspace.js";

const CODEX_DEFAULT =
  "C:\\Users\\Administrator\\AppData\\Local\\Programs\\OpenAI\\Codex\\bin\\codex.exe";
export type CodexOptions = {
  bin?: string;
  timeoutMs?: number;
  cwd?: string;
};
export type CodexRun = {
  task: string;
  state: string;
  executor: "codex";
  sessionId: string | null;
  durationMs: number;
  files: string[];
  coverPlaceholder: false;
};

export function parseCodexEvents(stdout: string) {
  let text = "";
  let sessionId: string | null = null;
  let failure = "";
  let usage: unknown = null;
  let completed = false;
  for (const line of stdout.split(/\r?\n/)) {
    const s = line.trim();
    if (!s.startsWith("{")) continue;
    let ev: Record<string, unknown>;
    try {
      ev = JSON.parse(s) as Record<string, unknown>;
    } catch {
      continue;
    }
    if (ev.type === "thread.started" && typeof ev.thread_id === "string")
      sessionId = ev.thread_id;
    if (ev.type === "item.completed") {
      const item = ev.item as Record<string, unknown> | undefined;
      if (item?.type === "agent_message" && typeof item.text === "string")
        text = item.text;
    }
    if (ev.type === "turn.completed") {
      completed = true;
      usage = ev.usage ?? null;
    }
    if (ev.type === "turn.failed") {
      const err = ev.error as { message?: string } | undefined;
      failure = err?.message || "turn.failed";
    }
    if (ev.type === "error" && !failure && typeof ev.message === "string")
      failure = ev.message;
  }
  if (failure || !completed || !text.trim())
    throw Error(
      "Codex 执行失败：" +
        (failure ||
          (completed ? "未返回最终回复" : "未收到 turn.completed 事件")),
    );
  return { text, sessionId, usage };
}

export function runCodexTask(
  s: Space,
  id: string,
  options: CodexOptions = {},
): CodexRun {
  const { prompt } = prepareTask(s, id, "codex");
  const bin = options.bin || process.env.YE17_CODEX_BIN || CODEX_DEFAULT;
  if (!has(bin)) throw Error("未找到 Codex 可执行文件：" + bin);
  const cwd = options.cwd || s.root;
  const started = Date.now();
  const env = { ...process.env };
  delete env.NODE_TLS_REJECT_UNAUTHORIZED;
  const r = spawnSync(
    bin,
    [
      "exec",
      "--sandbox",
      "read-only",
      "--skip-git-repo-check",
      "-C",
      cwd,
      "--color",
      "never",
      "--json",
      "-",
    ],
    {
      cwd,
      input: prompt,
      encoding: "utf8",
      timeout: options.timeoutMs ?? 240000,
      maxBuffer: 32 * 1024 * 1024,
      windowsHide: true,
      env,
    },
  );
  const wallMs = Date.now() - started;
  const stdout = String(r.stdout || ""),
    stderr = String(r.stderr || "");
  if (r.error) throw Error("启动 Codex 失败：" + r.error.message);
  let parsed: ReturnType<typeof parseCodexEvents>;
  try {
    parsed = parseCodexEvents(stdout);
  } catch (e) {
    const tail = (stderr || stdout).trim().slice(-300);
    throw Error((e as Error).message + (tail ? "；输出：" + tail : ""));
  }
  const files = parseDeliverables(parsed.text);
  const written = writeResult(
    s,
    id,
    {
      label: "Codex CLI",
      detail: "Codex exec（--sandbox read-only，stdin 任务，--json 事件流回读）",
      sessionId: parsed.sessionId,
      durationMs: wallMs,
      exitCode: r.status,
      raw: parsed.text,
    },
    files,
    {
      executor: "codex",
      sessionId: parsed.sessionId,
      usage: parsed.usage,
    },
  );
  return {
    task: id,
    state: job(s, id).state,
    executor: "codex",
    sessionId: parsed.sessionId,
    durationMs: wallMs,
    files: written,
    coverPlaceholder: false,
  };
}
