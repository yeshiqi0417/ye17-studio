// 真实执行器适配层：DeepSeek Harness（headless，只读权限，任务走 stdin，结果按 --json final 事件回读）
// 执行端只负责产出文本；本机适配层负责写文件、生成占位封面并登记回执，执行端始终是 read-only。
import { spawnSync } from "node:child_process";
import { writeFileSync as write, readFileSync as read, existsSync as has } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import { draft, folder, job, work } from "./core.js";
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
  version?: string;
  state: string;
  executor: "harness";
  sessionId: string | null;
  durationMs: number;
  files: string[];
  coverPlaceholder: true;
  log: string;
};

function crc32(buf: Buffer) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]!;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
function chunk(type: string, data: Buffer) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const head = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(head));
  return Buffer.concat([len, head, crc]);
}
// 占位封面：仅用于跑通流程（真实封面需接封面 Skill 后替换）；产出的是合法 PNG 位图。
export function makePlaceholderCover(width = 1200, height = 675) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  let seed = 7;
  for (let y = 0; y < height; y++) {
    const row = y * (width * 3 + 1);
    raw[row] = 0;
    for (let x = 0; x < width; x++) {
      const g = y / height,
        h = x / width;
      const band = y > height * 0.72 && y < height * 0.8 ? 1 : 0;
      const p = row + 1 + x * 3;
      raw[p] = band ? 236 : Math.round(24 + 20 * g + 16 * h);
      raw[p + 1] = band ? 232 : Math.round(64 + 46 * g + 22 * h);
      raw[p + 2] = band ? 216 : Math.round(52 + 34 * g + 26 * h);
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function buildPrompt(title: string, source: string, locked: string[]) {
  return [
    "你是「叶十七的AI工作台V2」的内容执行端。只根据下面的原稿和约束产出交付文本，不要编造原稿没有的经历、数据或引用。",
    "只输出一个 JSON 对象，不要代码块、不要解释、不要多余文字。",
    'JSON 必须恰好包含五个字符串字段：文案、口播稿、标题、镜头表、素材引用。每个字段用 Markdown 写。',
    "要求：",
    "- 文案：根据原稿整理的内容文案，结构清晰。",
    "- 口播稿：适合直接念出来的口语稿，保持原稿观点。",
    "- 标题：给 3 个标题候选，一行一个。",
    "- 镜头表：按口播顺序列出镜头（镜号、对应内容、画面建议）。",
    "- 素材引用：列出用到的原稿依据；没有外部素材就写“仅使用原稿，无外部素材”。",
    locked.length ? "- 以下原句必须逐字出现在口播稿中：\n" + locked.map((x) => "  · " + x).join("\n") : "",
    "",
    "作品标题：" + title,
    "原稿：",
    "---",
    source,
    "---",
  ]
    .filter(Boolean)
    .join("\n");
}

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

function parseDeliverables(text: string) {
  let s = text.trim();
  const fence = s.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fence) s = fence[1]!.trim();
  const a = s.indexOf("{"),
    b = s.lastIndexOf("}");
  if (a < 0 || b <= a) throw Error("执行端没有返回 JSON：" + s.slice(0, 200));
  let obj: Record<string, unknown>;
  try {
    obj = JSON.parse(s.slice(a, b + 1));
  } catch {
    throw Error("执行端返回的 JSON 无法解析：" + s.slice(a, a + 200));
  }
  const pick = (k: string) =>
    typeof obj[k] === "string" ? (obj[k] as string).trim() : "";
  const fields: Record<string, string> = {
    "文案.md": pick("文案"),
    "口播稿.md": pick("口播稿"),
    "标题.md": pick("标题"),
    "镜头表.md": pick("镜头表"),
    "素材引用.md": pick("素材引用"),
  };
  for (const [name, body] of Object.entries(fields))
    if (!body) throw Error("执行端缺少字段：" + name.replace(".md", ""));
  return fields;
}

export function runHarnessTask(
  s: Space,
  id: string,
  options: HarnessOptions = {},
): HarnessRun {
  const { task: t, state } = job(s, id);
  if (state !== "执行中") throw Error("任务不在执行中：" + state);
  const w = work(s, t.work);
  if (!w.allowExternal) throw Error("作品未开启外发授权");
  const bin = options.bin || process.env.YE17_DSH_BIN || DSH_DEFAULT;
  const patch = options.patch || process.env.YE17_DSH_PATCH || PATCH_DEFAULT;
  if (!has(bin)) throw Error("未找到 Harness 可执行文件：" + bin);
  if (!has(patch)) throw Error("未找到 Harness 补丁：" + patch);
  const dir = folder(s, id);
  const prompt = buildPrompt(w.title, read(draft(s, w.id), "utf8"), t.constraints);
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
    throw Error(
      `Harness 退出码 ${r.status}：` + (stderr || stdout).slice(-400),
    );
  const fin = parseFinal(stdout);
  if (!fin?.text)
    throw Error(
      "Harness 未返回 final 事件：" + (stderr || stdout).slice(-400),
    );
  const files = parseDeliverables(fin.text);
  const out = join(dir, "out");
  for (const [name, body] of Object.entries(files))
    write(join(out, name), body.endsWith("\n") ? body : body + "\n", "utf8");
  write(join(out, "封面.png"), makePlaceholderCover());
  const log =
    [
      "# 执行日志（DeepSeek Harness）",
      `- 时间：${new Date().toISOString()}`,
      `- 执行端：Harness headless（--permission-mode read-only，stdin 任务，--json 回读）`,
      `- sessionId：${fin.sessionId || "未知"}`,
      `- 耗时：${durationMs} ms，退出码：${r.status}`,
      `- 任务：${id}，作品：${w.id}，输入版本：${t.revision}，输入 hash：${t.inputHash}`,
      `- 封面：占位图（适配层生成，仅跑通用，待真实封面 Skill 替换）`,
      "",
      "## 执行端返回原文",
      fin.text,
      "",
    ].join("\n");
  write(join(dir, "log.md"), log, "utf8");
  write(
    join(dir, "result.json"),
    JSON.stringify({
      task: id,
      revision: t.revision,
      hash: t.inputHash,
      ok: true,
      executor: "harness",
      sessionId: fin.sessionId || null,
      durationMs,
      coverPlaceholder: true,
    }),
  );
  return {
    task: id,
    state: job(s, id).state,
    executor: "harness",
    sessionId: fin.sessionId || null,
    durationMs,
    files: [...Object.keys(files), "封面.png"],
    coverPlaceholder: true,
    log,
  };
}
