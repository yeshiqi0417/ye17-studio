# 创作者工作台 V2 · M0

Windows x64 本地开发骨架。独立产品仓库、空白个人工作区、七种核心对象、SQLite 流程、文件版本和离线样例。已提供本地网页用于真实作品主流程；其他原型页面尚未接入。

## 本地验证

当前机器已经安装项目依赖。在本目录运行 npm.cmd test 会编译并使用系统临时目录演练。npm.cmd run check 只初始化或检查仓库同级的「个人工作区」，重复运行不会覆盖现有笔记。首次从干净代码安装依赖可用 npm.cmd ci --ignore-scripts --registry=https://registry.npmjs.org。构建使用本机 npm 与 TypeScript，运行使用本项目锁定的 Node 24，内置 SQLite 可能显示实验性提示。

使用 Obsidian 时选择「个人工作区/知识库」。不要把整个工作区当作代码仓库。工作区在产品仓库外，备份时需单独保管。现阶段不要把真实私人数据交给外部模型。

## 开发入口

- [七对象与转换规则](contracts/index.ts)
- [意见规则](docs/intent-rules.md)
- [交付检查](docs/delivery-l2.md)
- [数据边界](docs/privacy.md)
- [虚构任务回执](fixtures/sample.ts)和[自动化验收](test/core.ts)

M0 只验证结构和本地规则。未测试真实上传、断电损坏、模型质量或外部发布助手。M1 先接一条真实作品，验证执行器、媒体、个人意见、实际封面和发布材料，保持手动终审。

## 真实执行器（DeepSeek Harness）

`src/harness.ts` 是第一个真实执行器适配层，已接入 headless 路径：

- 调用：`dsh.cmd --profile headless --patch executors/harness-patch.yml --permission-mode read-only --json -`，任务文本走 stdin，只回读 `final` 事件；不依赖退出码。
- 权限：执行端只读，不写工作区；产物由本机适配层写入 `.local/tasks/<id>/out/`、`result.json`、`log.md`。
- 外发前提：作品必须先调用 `authorizeExternal(s, workId, true)` 显式授权，否则拒绝启动执行端。
- 封面：由 `src/cover.ts` 用固定模板真实渲染（`deep-green-16x9` 1200×675 主封面 + `cream-3x4` 1080×1440 竖版），输出成品 PNG，自动做标题换行、字号回退、文字安全区与尺寸/PNG 结构检查，检查不过直接报错。
- 跑一条真实任务：`npm.cmd run harness:demo`（默认在系统临时目录建独立工作区，不碰个人工作区；可加 `--root <目录>` 指定位置）。演示只读取可公开的原稿文本，走完派单 → Harness 执行 → 采集成版本 → 待验收。
- 相关环境变量：`YE17_DSH_BIN` 可覆盖 `dsh.cmd` 路径，`YE17_DSH_PATCH` 可覆盖补丁路径；`NODE_TLS_REJECT_UNAUTHORIZED` 在子进程环境中被移除。

## 真实执行器（WorkBuddy CLI）

`src/workbuddy.ts` 是第二个真实执行器，共用 `src/executor.ts` 的提示词、交付校验、真实封面与回执逻辑：

- 调用：用独立 Node 22 启动官方 CLI `@tencent-ai/codebuddy-code`，参数 `-p <任务> --tools "" --output-format json`；任务文本直接作为参数传入，清空宿主继承的 `CODEBUDDY_*` 环境变量，不携带外部凭据。
- 回读：解析 stdout 的事件数组，取 `type === "result"` 项；认证失败和成功退出码都是 0，因此只认 `is_error === false` 且 `result` 非空，失败时报错会带上 stderr 片段（含未登录提示）。
- 权限：`--tools ""` 禁用全部工具，只做纯文本生成；写文件仍由本机适配层完成。外发同样需要 `authorizeExternal`。
- 封面：与 Harness 共用 `cover.ts` 的真实模板封面。
- 跑一条真实任务：`npm.cmd run workbuddy:demo`（可用 `--root <目录>` 指定位置）。前提是本机官方 CLI 已登录（配置页“授权登录”或终端 `/login`）；未登录时会直接报“尚未登录”。
- 环境变量：`YE17_WB_NODE`、`YE17_WB_CLI` 可覆盖 Node 22 与 CLI 路径。

## 真实执行器（Codex CLI）

`src/codex.ts` 是第三个真实执行器，同样复用 `src/executor.ts`：

- 调用：`codex.exe exec --sandbox read-only --skip-git-repo-check -C <工作区> --color never --json -`，任务文本走 stdin；不依赖用户全局 `sandbox_mode`，始终显式只读。
- 回读：解析 JSONL 事件流，`thread.started` 取 `thread_id`，`item.completed` 的 `agent_message` 取最终文本，`turn.completed` 表示结束；遇到 `turn.failed` / `error` 或缺少完成事件都视为失败（不按退出码判断）。
- 权限：只读沙箱；写文件仍由本机适配层完成，外发同样需要 `authorizeExternal`。
- 封面：与 Harness 共用 `cover.ts` 的真实模板封面。
- 跑一条真实任务：`npm.cmd run codex:demo`（可用 `--root <目录>` 指定）；本机 Codex 配额不足时会明确报错并保留原始错误信息。
- 环境变量：`YE17_CODEX_BIN` 可覆盖 Codex 可执行文件路径。

## 本地真实工作台与采集/素材/发布

- `src/server.ts`：本地服务（默认 `http://127.0.0.1:8790/`，工作区 `../个人工作区`，可用 `YE17_PORT`、`YE17_WORKSPACE` 覆盖），提供作品/任务/验收、原稿与候选编辑，以及采集/素材/发布接口；同时托管 `M1全景交互版` 原型，其中 P04/P05/P07/P14/P20/P22/P27/P28/P31/P32 为真实页面。派单子进程以独立进程组（`detached` + `unref`）启动，服务被杀后任务继续执行；重启后可见待验收，或按完整回执手动回收，不自动重派。
- `src/collect.ts`：采集来源登记（只在本机记录，不联网抓取、不下载）、素材新建/编辑/删除、组合保存为快照（`sources` / `materials` / `combos` 表）。接口：`GET /api/sources`、`GET /api/materials`、`POST /api/source/add|remove`、`/api/material/add|update|remove`、`/api/combo/save|remove`。
- `src/release.ts`：发布材料只认本人定稿、文件完整且未过期的版本；五平台（B站/抖音/小红书/视频号/公众号）草稿与核对、成片登记（换片后全部平台需重新核对）、五平台核对后组装发布包，写入 `作品/<作品id>/06_发布包/发布包-N.json|md` 快照、登记手动发布的链接。不登录平台、不上传、不代发。接口：`GET /api/release?work=`、`POST /api/release/draft|check|video|publish|package`。
- 所有写接口需要 `X-Ye17-Workbench: 1` 与同源 `Origin`，否则 403。详细验收见仓库根目录《真实执行端全链路与采集素材发布验收.md》。
- 测试脚本：`npm.cmd test`（核心规则 46 项）、`npm.cmd run test:browser`、`npm.cmd run test:library`（P07/P14/P28 页面全流程 + 390px）、`npm.cmd run test:audit`（45 页 × 5 视口溢出/挤压审计，可加 `-- --real --shot`）、`npm.cmd run test:real`（真实调用 Harness/Codex，消耗配额，输出真实执行端全链路结果）。
