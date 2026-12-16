# 本地开发

## 环境与安装

使用Node.js 24，版本提示见根目录`.nvmrc`。本次整理环境为Node.js 24.18.0、npm 11.16.0；其他系统与版本需独立验证。依赖锁文件使用npm lockfile v3，资源地址指向官方npm注册表。

```bash
npm ci
npm run dev -- --host 127.0.0.1
```

默认页面地址由Vite输出。端口被占用时它可能选择其他端口。首次安装需要网络；默认离线导师模式无需配置环境变量或API Key。

## 命令

| 命令 | 作用 |
| --- | --- |
| `npm run dev -- --host 127.0.0.1` | 本机开发服务 |
| `npm run typecheck` | TypeScript检查 |
| `npm test` | Vitest一次性执行 |
| `npm run build` | 输出生产静态文件到`dist/` |
| `npm run preview -- --host 127.0.0.1` | 本机预览生产构建 |
| `npm run check` | 类型、测试、构建顺序执行 |
| `npm run notices` | 从锁文件与已安装运行依赖生成第三方声明 |

`package.json`中的`private: true`防止误发布到npm，不影响上传GitHub公开仓库。竞赛迭代曾以V2.3等标签描述，npm包版本仍为1.0.0，两者不能混作同一版本号。

## 模块职责

```mermaid
flowchart LR
  UI[React工作台与控件] --> Lesson[小关流程与实验状态]
  Lesson --> DSP[DSP纯函数]
  DSP --> Display[Canvas与SVG]
  Lesson --> Audio[Web Audio]
  Lesson --> Mentor[离线专属问答]
  Lesson --> Store[浏览器本地进度]
```

`src/data/actAsks.ts`按章节和小关提供问答；`knowledgeCards.ts`提供知识卡、线索和确认题。`useLesson.ts`管理探索、验证、卡片和总结流程。改教学条件时应同时核对这几处，避免修改控件后遗留过时文案。

## 验证方式

现有测试覆盖DSP、音频环境降级、绘图辅助、勋章、导师、状态、Toast队列和抛硬币快照。测试数量可能随贡献变化，以实际运行结果为准。

UI改动还需浏览器验证：至少检查1280×720桌面、375×812窄屏，参数边界、切关、重置、知识卡、音频停止和PNG下载。运行`npm test`不包含这些浏览器验收。

未来若启用远程AI，需另行设计服务端密钥与请求保护，并检查旧的配置存储。当前远程导师实现是扩展代码，不能据此宣称实时问答已上线。

## 导出发布源码

维护者可使用PowerShell 7运行：

```powershell
pwsh -File scripts/export-public.ps1
```

脚本按明确清单创建新目录与ZIP，默认放入本地`发布准备/`，附逐文件SHA-256清单。它不复制Git历史、依赖安装目录、构建产物、比赛草稿和私下评审，也不连接GitHub。每次生成新目录，不覆盖之前副本。
