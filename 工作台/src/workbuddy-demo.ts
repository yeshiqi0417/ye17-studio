// 第二条真实执行路径：用 WorkBuddy 官方 CLI 执行同一条内容交付，并走完 派单→回读→归档 流程。
// 用法：node dist/src/workbuddy-demo.js [--root <工作区目录>]
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { init, summary } from "./workspace.js";
import {
  authorizeExternal,
  collect,
  create,
  dispatch,
  folder,
  job,
  work,
} from "./core.js";
import { runWorkBuddyTask } from "./workbuddy.js";
import { skill } from "../fixtures/sample.js";

const args = process.argv.slice(2);
const i = args.indexOf("--root");
const root =
  i >= 0 && args[i + 1]
    ? resolve(args[i + 1]!)
    : mkdtempSync(join(tmpdir(), "ye17-workbuddy-"));
const title = "为什么我要重做自己的 AI 工作台";
const source =
  "我以前用 AI 的方式，是每次有新想法就打开一个对话框，把要求重新说一遍。写着写着，文件散在桌面和十几个文件夹里，旧版本分不清，选题和审美还常常被 AI 带着走。所以我决定重做自己的工作台：它负责保存作品、资料、版本和每一步的意见，AI 只在我划定的范围内执行；选题和审美由我自己决定。";

const s = init(root);
try {
  const w = create(s, title, source);
  authorizeExternal(s, w, true);
  const id = "workbuddy-1";
  dispatch(s, w, id, skill, "workbuddy");
  const run = runWorkBuddyTask(s, id);
  const version = collect(s, id);
  const outDir = join(folder(s, id), "out");
  const preview = Object.fromEntries(
    ["文案.md", "口播稿.md", "标题.md", "镜头表.md", "素材引用.md"].map(
      (n) => [n, readFileSync(join(outDir, n), "utf8")],
    ),
  );
  console.log(
    JSON.stringify(
      {
        root,
        workId: w,
        task: id,
        version,
        state: job(s, id).state,
        revision: work(s, w).revision,
        summary: summary(s),
        run: {
          executor: run.executor,
          sessionId: run.sessionId,
          durationMs: run.durationMs,
          files: run.files,
          coverPlaceholder: run.coverPlaceholder,
        },
        outDir,
        preview,
      },
      null,
      2,
    ),
  );
} finally {
  s.db.close();
}
