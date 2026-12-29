// 真实执行器适配层：DeepSeek Harness（headless，只读权限，任务走 stdin，结果按 --json final 事件回读）
import { spawnSync } from "node:child_process";
import { existsSync as has } from "node:fs";
import { fileURLToPath } from "node:url";
import { job } from "./core.js";
import {
  parseDeliverables,
  prepareTask,
  writeResult,
} from "./executor.js";
import type { Space } from "./workspace.js";

const DSH_DEFAULT =
  "D:\\Program Files\\DeepSeek Harness\\resources\\runtime\\cli\\bin\\dsh.cmd";
const PATCH_DEFAULT = fileURLToPath(
  new URL("../../executors/harness-patch.yml", import.meta.url),
);
export type HarnessOptions = {
  bin?: string;
  patch?: string;
  timeoutMs?: number;
  cwd?: string;
};
export type HarnessRun = {
  task: string;
  state: string;
  executor: "harness";
  sessionId: string | null;
  durationMs: number;
  files: string[];
  coverPlaceholder: false;
  log: string;
};

function parseFinal(stdout: string) {
  let final: { text?: string; sessionId?: string } | null = null;
  for (const line of stdout.split(/\r?\n/)) {
    const s = line.trim();
    if (!s.startsWith("{")) continue;
    try {
      const ev = JSON.parse(s) as Record<string, unknown>;
      if (ev.type === "final" && typeof ev.text === "string") {
        const reason = ev.reason as { kind?: string } | undefined;
        if (!reason?.kind || reason.kind === "completed")
          final = { text: ev.text, sessionId: ev.sessionId as string | undefined };
      }
    } catch {}
  }
  return final;
}

export function runHarnessTask(
  s: Space,
  id: string,
  options: HarnessOptions = {},
): HarnessRun {
  const { prompt } = prepareTask(s, id, "harness");
  const bin = options.bin || process.env.YE17_DSH_BIN || DSH_DEFAULT;
  const patch = options.patch || process.env.YE17_DSH_PATCH || PATCH_DEFAULT;
  if (!has(bin)) throw Error("未找到 Harness 可执行文件：" + bin);
  if (!has(patch)) throw Error("未找到 Harness 补丁：" + patch);
  const started = Date.now();
  const env = { ...process.env };
  delete env.NODE_TLS_REJECT_UNAUTHORIZED;
  const cmdLine = `""${bin}" --profile headless --patch "${patch}" --permission-mode read-only --json -"`;
  const r = spawnSync(process.env.ComSpec || "cmd.exe", ["/d", "/s", "/c", cmdLine], {
    cwd: options.cwd || s.root,
    input: prompt,
    encoding: "utf8",
    windowsVerbatimArguments: true,
    timeout: options.timeoutMs ?? 180000,
    maxBuffer: 16 * 1024 * 1024,
    env,
  });
  const durationMs = Date.now() - started;
  const stdout = String(r.stdout || ""),
    stderr = String(r.stderr || "");
  if (r.error) throw Error("启动 Harness 失败：" + r.error.message);
  if (r.status !== 0)
    throw Error(`Harness 退出码 ${r.status}：` + (stderr || stdout).slice(-400));
  const fin = parseFinal(stdout);
  if (!fin?.text)
    throw Error("Harness 未返回 final 事件：" + (stderr || stdout).slice(-400));
  const files = parseDeliverables(fin.text);
  const written = writeResult(
    s,
    id,
    {
      label: "DeepSeek Harness",
      detail: "Harness headless（--permission-mode read-only，stdin 任务，--json 回读）",
      sessionId: fin.sessionId || null,
      durationMs,
      exitCode: r.status,
      raw: fin.text,
    },
    files,
    { executor: "harness", sessionId: fin.sessionId || null },
  );
  return {
    task: id,
    state: job(s, id).state,
    executor: "harness",
    sessionId: fin.sessionId || null,
    durationMs,
    files: written,
    coverPlaceholder: false,
    log: "",
  };
}
