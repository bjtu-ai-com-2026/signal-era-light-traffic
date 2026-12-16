# 文档索引

第一次使用项目，从根目录[README](../README.md)开始。准备修改代码时，先看开发与模型说明。

| 文档 | 用途 |
| --- | --- |
| [DEVELOPMENT.md](DEVELOPMENT.md) | 环境、运行、测试和目录职责 |
| [DEPLOYMENT.md](DEPLOYMENT.md) | 静态构建、Hash路由和部署核对 |
| [MODEL-NOTES.md](MODEL-NOTES.md) | 当前模型、已知简化与教学改进方向 |
| [ASSETS.md](ASSETS.md) | 人物插画、引文和待补的来源与授权 |
| [DEPENDENCIES.md](DEPENDENCIES.md) | 依赖版本、审计与第三方许可 |
| [CONTRIBUTING.md](../CONTRIBUTING.md) | Issue、PR与贡献验证 |
| [开发提示词](../prompts/README.md) | 用户需求整理、Gemini设计与分阶段开发指令 |

## 历史设计资料

以下文件保留了原型的设计过程，可用于理解背景，不是当前功能的验收证明。原有标题和正文未为了发布而重写，其中的断言应结合现有代码重新核实。

| 文件 | 阅读时需要注意 |
| --- | --- |
| [01-design-spec.md](01-design-spec.md) | 早期V1设计，头像、聊天布局、血条和评级有大量过时内容 |
| [02-visual-system.md](02-visual-system.md) | 早期视觉设计，SVG人脸等内容已经替换 |
| [03-dsp-math-spec.md](03-dsp-math-spec.md) | 数学与测试参考，部分关卡条件或简化需要结合实现审查 |
| [04-humanities-corpus.md](04-humanities-corpus.md) | 人文语料整理；引用的教师材料未随仓库提供，来源链尚需补齐 |
| [05-qa-acceptance.md](05-qa-acceptance.md) | 设计时的检查表，勾选要求不能当成实际测试记录 |
| [V2-OVERHAUL-SPEC.md](V2-OVERHAUL-SPEC.md) | V2重构提案，后续已有两关合并等调整 |

`.qoder/rules/`与`AGENTS.md`保留原有开发约定。开发提示词单独收录在`prompts/`，其中早期方案按历史资料阅读。教学视频及制作文件放在独立的[视频仓库](https://github.com/bjtu-ai-com-2026/communication-videos)。
