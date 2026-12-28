import { writeFileSync as write } from "node:fs";
import { join } from "node:path";
import type { Binding, Intent } from "../contracts/index.js";
import { folder, job } from "../src/core.js";
import type { Space } from "../src/workspace.js";
export const skill: Binding = {
  id: "sample",
  version: "1",
  source: "默认",
  compatible: true,
  mode: "本地",
};
export const note = (
  order: number,
  action: Intent["action"],
  original = "原句",
  scope = "开头",
): Intent => ({
  id: "n" + order,
  order,
  action,
  scope,
  original,
  instruction: original,
  actor: "本人",
  privacy: "可公开",
});
// Structural placeholder only. No actual artwork in M0.
export const image = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);
export function receipt(s: Space, id: string, voice = "原句。虚构演练。") {
  const t = job(s, id).task,
    d = folder(s, id);
  const outputs: Record<string, string | Buffer> = {
    "文案.md": "演练",
    "口播稿.md": voice,
    "标题.md": "演练",
    "镜头表.md": "镜头一",
    "素材引用.md": "示例编号",
    "封面.png": image,
  };
  for (const [k, v] of Object.entries(outputs)) write(join(d, "out", k), v);
  write(join(d, "log.md"), "fixture");
  write(
    join(d, "result.json"),
    JSON.stringify({
      task: id,
      revision: t.revision,
      hash: t.inputHash,
      ok: true,
    }),
  );
}
