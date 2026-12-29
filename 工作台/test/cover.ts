import test from "node:test";
import assert from "node:assert/strict";
import { renderCover, renderCoverSet, COVER_TEMPLATES } from "../src/cover.js";

test("C01 横版与竖版封面均为合法 PNG，尺寸与模板一致", () => {
  const set = renderCoverSet("为什么我要重做自己的 AI 工作台");
  for (const [r, tpl] of [
    [set.main, COVER_TEMPLATES[0]],
    [set.vertical, COVER_TEMPLATES[1]],
  ] as const) {
    const b = r.buffer;
    assert.equal(b.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(b.readUInt32BE(16), tpl.width);
    assert.equal(b.readUInt32BE(20), tpl.height);
    assert.equal(r.meta.template, tpl.id);
    assert.ok(r.meta.lines.length >= 1 && r.meta.lines.length <= 4);
    assert.equal(r.meta.safeArea.ok, true);
    assert.deepEqual(r.meta.checks, {
      pngSignature: true,
      dimensions: true,
      safeArea: true,
      linesWithinLimit: true,
    });
    assert.ok(b.length > 20_000, "应为真实渲染位图而非 1 像素占位");
  }
});

test("C02 超长标题自动缩字号/折行，仍在安全区内", () => {
  const title =
    "为什么我要把用了三年的创作流程全部重做一遍并且坚持把选题和审美留给自己决定的一篇很长很长的标题";
  const r = renderCover(title, "deep-green-16x9");
  assert.ok(r.meta.lines.length <= 3);
  assert.ok(r.meta.fontSize <= 94 && r.meta.fontSize >= 62);
  const box = r.meta.safeArea;
  assert.ok(box.x >= box.margin);
  assert.ok(box.x + box.width <= 1200 - box.margin + 1);
  assert.ok(box.y + box.height <= 675 - box.margin);
  assert.equal(r.meta.checks.safeArea, true);
});

test("C03 空标题回退默认名；同标题重复渲染稳定", () => {
  const a = renderCover("   ");
  assert.deepEqual(a.meta.lines, ["未命名作品"]);
  const b1 = renderCover("测试标题");
  const b2 = renderCover("测试标题");
  assert.equal(b1.buffer.length, b2.buffer.length);
  assert.equal(b1.meta.fontSize, b2.meta.fontSize);
});

test("C04 断行均衡：不拆开词语、不出现孤字尾行", () => {
  const r = renderCover("为什么我要重做自己的 AI 工作台", "cream-3x4");
  assert.deepEqual(r.meta.lines, ["为什么我要重做", "自己的 AI 工作台"]);
  for (const line of r.meta.lines) assert.ok(line.length >= 2);
  const h = renderCover("为什么我要重做自己的 AI 工作台", "deep-green-16x9");
  assert.deepEqual(h.meta.lines, ["为什么我要重做", "自己的 AI 工作台"]);
});
