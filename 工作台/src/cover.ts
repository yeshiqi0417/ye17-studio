// 真实封面渲染：固定模板 + 中文排版 + 安全区与尺寸检查（SVG → PNG，输出成品位图）
import { existsSync as has } from "node:fs";
import { Resvg } from "@resvg/resvg-js";

export const COVER_TEMPLATES = [
  { id: "deep-green-16x9", label: "深绿横版 16:9", width: 1200, height: 675 },
  { id: "cream-3x4", label: "米白竖版 3:4", width: 1080, height: 1440 },
] as const;
export type CoverTemplateId = (typeof COVER_TEMPLATES)[number]["id"];
export type CoverMeta = {
  template: CoverTemplateId;
  label: string;
  width: number;
  height: number;
  fontSize: number;
  lines: string[];
  safeArea: { margin: number; x: number; y: number; width: number; height: number; ok: boolean };
  checks: { pngSignature: boolean; dimensions: boolean; safeArea: boolean; linesWithinLimit: boolean };
};
export type RenderedCover = { buffer: Buffer; meta: CoverMeta };

const FONT_FILES = [
  "C:\\Windows\\Fonts\\msyhbd.ttc",
  "C:\\Windows\\Fonts\\msyh.ttc",
  "C:\\Windows\\Fonts\\simhei.ttf",
].filter((p) => has(p));
const FONT_OPTIONS = {
  fontFiles: FONT_FILES,
  loadSystemFonts: true,
  defaultFontFamily: "Microsoft YaHei",
};

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}
function charWidth(ch: string, fs: number) {
  if (ch === " ") return fs * 0.32;
  if (ch.charCodeAt(0) < 256) return fs * (/[A-Z]/.test(ch) ? 0.66 : 0.56);
  return fs * (/[，。、！？：；,.!?:;·]/.test(ch) ? 0.55 : 1);
}
function tokenize(title: string) {
  const tokens: string[] = [];
  for (let i = 0; i < title.length; ) {
    const ch = title[i]!;
    if (/[A-Za-z0-9]/.test(ch)) {
      let j = i + 1;
      while (j < title.length && /[A-Za-z0-9]/.test(title[j]!)) j++;
      tokens.push(title.slice(i, j));
      i = j;
    } else {
      tokens.push(ch);
      i++;
    }
  }
  return tokens;
}
function textWidth(s: string, fs: number) {
  return s.split("").reduce((n, c) => n + charWidth(c, fs), 0);
}
// 在行数不变的前提下重排断行，让各行宽度尽量均衡（避免“自/己的”这类拆词和孤字尾行）
function wrapBalanced(toks: string[], n: number, maxWidth: number, fs: number) {
  const m = toks.length;
  if (n <= 1 || n > m) return null;
  const INF = Number.POSITIVE_INFINITY;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(INF));
  const cut: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(-1));
  const avg = textWidth(toks.join(""), fs) / n;
  dp[0]![0] = 0;
  for (let k = 1; k <= n; k++) {
    for (let i = k; i <= m - (n - k); i++) {
      for (let j = k - 1; j < i; j++) {
        const prev = dp[k - 1]![j]!;
        if (prev === INF) continue;
        const w = textWidth(toks.slice(j, i).join(""), fs);
        if (w > maxWidth) continue;
        const cost = prev + (w - avg) * (w - avg);
        if (cost < dp[k]![i]!) {
          dp[k]![i] = cost;
          cut[k]![i] = j;
        }
      }
    }
  }
  if (dp[n]![m] === INF) return null;
  const lines: string[] = [];
  let i = m;
  for (let k = n; k >= 1; k--) {
    const j = cut[k]![i]!;
    lines.unshift(toks.slice(j, i).join("").trim());
    i = j;
  }
  return lines;
}
function wrapRaw(title: string, maxWidth: number, fs: number) {
  const toks = tokenize(title);
  const lines: string[] = [];
  let cur = "";
  let w = 0;
  for (const tok of toks) {
    const tw = textWidth(tok, fs);
    if (cur && w + tw > maxWidth) {
      lines.push(cur.trimEnd());
      cur = tok;
      w = tw;
    } else {
      cur += tok;
      w += tw;
    }
  }
  if (cur.trim()) lines.push(cur.trimEnd());
  return wrapBalanced(toks, lines.length, maxWidth, fs) || lines;
}
function truncate(lines: string[], fs: number, maxWidth: number, maxLines: number) {
  if (lines.length <= maxLines) return lines;
  const out = lines.slice(0, maxLines);
  let last = out[maxLines - 1]!;
  const ell = "…";
  while (last && last.split("").reduce((n, c) => n + charWidth(c, fs), 0) + charWidth(ell, fs) > maxWidth)
    last = last.slice(0, -1);
  out[maxLines - 1] = last + ell;
  return out;
}

function svgHorizontal(title: string, lines: string[], fs: number, safeW: number) {
  const W = 1200,
    H = 675,
    M = 76,
    lh = Math.round(fs * 1.32),
    top = 210,
    blockH = lines.length * lh;
  const textEls = lines
    .map(
      (line, i) =>
        `<text x="${M + 30}" y="${top + fs * 0.86 + i * lh}" font-size="${fs}" font-weight="700" fill="#f8f4e8" letter-spacing="1">${esc(line)}</text>`,
    )
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b261f"/><stop offset="0.55" stop-color="#143d30"/><stop offset="1" stop-color="#1d5140"/></linearGradient>
  <radialGradient id="glow" cx="0.82" cy="0.2" r="0.7"><stop offset="0" stop-color="#7fc7a2" stop-opacity="0.22"/><stop offset="1" stop-color="#7fc7a2" stop-opacity="0"/></radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<rect width="${W}" height="${H}" fill="url(#glow)"/>
<circle cx="1070" cy="120" r="190" fill="none" stroke="#c9e6d5" stroke-opacity="0.14" stroke-width="2"/>
<circle cx="1070" cy="120" r="128" fill="none" stroke="#c9e6d5" stroke-opacity="0.1" stroke-width="2"/>
<rect x="${M}" y="88" width="10" height="30" rx="3" fill="#e2b45c"/>
<text x="${M + 26}" y="112" font-size="26" font-weight="700" fill="#d9c9a3" letter-spacing="3">叶十七 · AI 工作台</text>
<rect x="${M}" y="${top - 46}" width="6" height="${Math.max(blockH + 92, 120)}" rx="4" fill="#e2b45c" fill-opacity="0.9"/>
${textEls}
<rect x="${M + 30}" y="${top + blockH + 34}" width="92" height="6" rx="3" fill="#e2b45c"/>
<text x="${M}" y="${H - 56}" font-size="24" fill="#b9d2c5">创作者工作台 · 真实任务产出</text>
<text x="${W - M}" y="${H - 56}" font-size="24" fill="#8fb3a2" text-anchor="end">16:9 · 1200×675</text>
</svg>`;
  return { svg, textBox: { x: M + 30, y: top, width: safeW, height: blockH } };
}

function svgVertical(title: string, lines: string[], fs: number, safeW: number) {
  const W = 1080,
    H = 1440,
    M = 88,
    lh = Math.round(fs * 1.26),
    top = 330,
    blockH = lines.length * lh;
  const textEls = lines
    .map(
      (line, i) =>
        `<text x="${M}" y="${top + fs * 0.86 + i * lh}" font-size="${fs}" font-weight="700" fill="#15362c">${esc(line)}</text>`,
    )
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="${W}" height="${H}" fill="#f4efe4"/>
<circle cx="980" cy="150" r="220" fill="#e7dcc4" fill-opacity="0.75"/>
<circle cx="1180" cy="1130" r="260" fill="#dfe7dc" fill-opacity="0.8"/>
<rect x="${M}" y="96" width="330" height="64" rx="32" fill="#15362c"/>
<text x="${M + 165}" y="137" font-size="26" font-weight="700" fill="#f4efe4" text-anchor="middle" letter-spacing="2">叶十七 · AI 工作台</text>
<rect x="${M}" y="${top - 46}" width="64" height="8" rx="4" fill="#d98b4a"/>
${textEls}
<rect x="${M}" y="${top + blockH + 46}" width="120" height="6" rx="3" fill="#15362c" fill-opacity="0.25"/>
<rect x="0" y="1180" width="${W}" height="260" fill="#15362c"/>
<text x="${M}" y="1280" font-size="36" font-weight="700" fill="#f4efe4" letter-spacing="2">创作者工作台</text>
<text x="${M}" y="1334" font-size="26" fill="#b7c9be">真实任务产出 · 可追溯版本</text>
<circle cx="${W - M - 12}" cy="1290" r="12" fill="#e2b45c"/>
<circle cx="${W - M - 54}" cy="1290" r="12" fill="#7fb79b"/>
<circle cx="${W - M - 96}" cy="1290" r="12" fill="#f4efe4" fill-opacity="0.6"/>
</svg>`;
  return { svg, textBox: { x: M, y: top, width: safeW, height: blockH } };
}

function pngSize(buf: Buffer) {
  if (
    buf.length < 33 ||
    buf.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a" ||
    buf.toString("ascii", 12, 16) !== "IHDR"
  )
    throw Error("封面不是有效 PNG");
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

export function renderCover(
  rawTitle: string,
  templateId: CoverTemplateId = "deep-green-16x9",
): RenderedCover {
  const tpl = COVER_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) throw Error("未知封面模板：" + templateId);
  const title = rawTitle.replace(/\s+/g, " ").trim() || "未命名作品";
  const margin = tpl.width === 1200 ? 76 : 88;
  const safeW = tpl.width - margin * 2 - (templateId === "deep-green-16x9" ? 30 : 0);
  const fontSizes = templateId === "deep-green-16x9" ? [94, 86, 78, 70, 62] : [108, 98, 88, 78, 68];
  const maxLines = templateId === "deep-green-16x9" ? 3 : 4;
  let fs = fontSizes[fontSizes.length - 1]!;
  let rawLines: string[] = [];
  let fitted = false;
  for (const size of fontSizes) {
    const ls = wrapRaw(title, safeW, size);
    if (ls.length <= maxLines) {
      fs = size;
      rawLines = ls;
      fitted = true;
      break;
    }
  }
  if (!fitted) rawLines = truncate(wrapRaw(title, safeW, fs), fs, safeW, maxLines);
  const lines = rawLines;
  const built =
    templateId === "deep-green-16x9"
      ? svgHorizontal(title, lines, fs, safeW)
      : svgVertical(title, lines, fs, safeW);
  const png = Buffer.from(new Resvg(built.svg, { font: FONT_OPTIONS }).render().asPng());
  const size = pngSize(png);
  const box = built.textBox;
  const safeAreaOk =
    box.x >= margin &&
    box.y >= margin &&
    box.x + box.width <= tpl.width - margin + 1 &&
    box.y + box.height <= tpl.height - margin;
  const checks = {
    pngSignature: true,
    dimensions: size.width === tpl.width && size.height === tpl.height,
    safeArea: safeAreaOk,
    linesWithinLimit: lines.length >= 1 && lines.length <= maxLines,
  };
  if (!checks.dimensions || !checks.safeArea || !checks.linesWithinLimit)
    throw Error("封面检查未通过：" + JSON.stringify(checks));
  return {
    buffer: png,
    meta: {
      template: templateId,
      label: tpl.label,
      width: size.width,
      height: size.height,
      fontSize: fs,
      lines,
      safeArea: { margin, ...box, ok: safeAreaOk },
      checks,
    },
  };
}

// 一次生成横版主封面与竖版备用封面
export function renderCoverSet(title: string) {
  const main = renderCover(title, "deep-green-16x9");
  const vertical = renderCover(title, "cream-3x4");
  return { main, vertical };
}
