// 执行器公共部分：任务提示词、交付 JSON 校验、占位封面、产物与回执写入。
// 各执行端适配器（Harness / WorkBuddy 等）只负责调用执行端并返回文本，权限始终留在本机适配层。
import { writeFileSync as write, readFileSync as read } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";
import { draft, folder, job, work } from "./core.js";
import type { Space } from "./workspace.js";

export const DELIVERABLE_NAMES = [
  "文案.md",
  "口播稿.md",
  "标题.md",
  "镜头表.md",
  "素材引用.md",
] as const;

export type Deliverables = Record<(typeof DELIVERABLE_NAMES)[number], string>;

export function buildPrompt(title: string, source: string, locked: string[]) {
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

export function parseDeliverables(text: string): Deliverables {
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
  return fields as Deliverables;
}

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

export function prepareTask(
  s: Space,
  id: string,
  executor: "harness" | "workbuddy" | "codex",
) {
  const { task: t, state } = job(s, id);
  if (state !== "执行中") throw Error("任务不在执行中：" + state);
  const w = work(s, t.work);
  if (!w.allowExternal) throw Error("作品未开启外发授权");
  return { t, w, prompt: buildPrompt(w.title, read(draft(s, w.id), "utf8"), t.constraints), dir: folder(s, id) };
}

export type ExecutorMeta = {
  label: string;
  detail: string;
  sessionId: string | null;
  durationMs: number;
  exitCode: number | null;
  raw: string;
};

// 写入产物、占位封面、log.md、result.json；返回产物清单
export function writeResult(
  s: Space,
  id: string,
  meta: ExecutorMeta,
  files: Deliverables,
  extra: Record<string, unknown> = {},
) {
  const { task: t, state: _state } = job(s, id);
  const dir = folder(s, id);
  const out = join(dir, "out");
  for (const [name, body] of Object.entries(files))
    write(join(out, name), body.endsWith("\n") ? body : body + "\n", "utf8");
  write(join(out, "封面.png"), makePlaceholderCover());
  const log = [
    `# 执行日志（${meta.label}）`,
    `- 时间：${new Date().toISOString()}`,
    `- 执行端：${meta.detail}`,
    `- sessionId：${meta.sessionId || "未知"}`,
    `- 耗时：${meta.durationMs} ms，退出码：${meta.exitCode ?? "未知"}`,
    `- 任务：${id}，作品：${t.work}，输入版本：${t.revision}，输入 hash：${t.inputHash}`,
    `- 封面：占位图（适配层生成，仅跑通用，待真实封面 Skill 替换）`,
    "",
    "## 执行端返回原文",
    meta.raw,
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
      sessionId: meta.sessionId || null,
      durationMs: meta.durationMs,
      coverPlaceholder: true,
      ...extra,
    }),
  );
  return [...Object.keys(files), "封面.png"];
}
