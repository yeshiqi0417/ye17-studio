# 创作者工作台 V2 · M0

Windows x64 本地开发骨架。独立产品仓库、空白个人工作区、七种核心对象、SQLite 流程、文件版本和离线样例。还没有网页界面或在线创作服务。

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
## 页面接入：新建作品 → 派单 → 待验收

页面（M1 `P45 AI 配置` 的“真实任务 · 新建作品派单”卡片）通过本地配置服务 `wb-accounts/server.mjs` 的 `/api/workbench/*` 接口调用本工作台，工作区默认是 `个人工作区`：

- `src/task-runner.ts`：单条任务执行入口（`node dist/src/task-runner.js --root <工作区> --task <编号>`），按任务记录的执行端调用 Harness / WorkBuddy / Codex，成功后 `collect` 为待验收版本，失败时调用 `core.fail` 把任务标为「失败」，并把进度/结果写入任务目录 `runner.json` 供页面轮询。
- `POST /api/workbench/works` `{title, source, executor}`：新建作品 → 自动开启外发授权 → `dispatch` 派单 → 后台启动 `task-runner`。同一时间只允许一条执行中任务。
- `GET /api/workbench/works`：作品与最近任务列表（状态、执行端、待验收候选、封面地址）。
- `GET /api/workbench/works/:id`：单个作品详情（任务、runner 进度、待验收版本的五份文本与封面）。
- `GET /api/workbench/versions/:vid/files/:name`：按版本清单读取产物文件并校验 hash（封面 PNG、文本文档）。
- 测试时可用 `PORT=8788 YE17_WORKBENCH_WS=<临时目录>` 启动独立服务，避免污染个人工作区。
