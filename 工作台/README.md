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