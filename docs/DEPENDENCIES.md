# 依赖与审计

依赖精确版本以`package-lock.json`为准。安装使用`npm ci`，避免首次克隆后无意刷新版本。

## 依赖用途

| 直接依赖 | 用途 |
| --- | --- |
| `react`、`react-dom` | 页面与组件 |
| `lucide-react` | 界面图标 |
| `vite`、`@vitejs/plugin-react` | 本地开发与静态构建 |
| `typescript`、React类型包 | 类型检查 |
| `tailwindcss`、`postcss`、`autoprefixer` | 样式构建 |
| `vitest` | 单元测试 |

不提交`node_modules/`，但保留锁文件。第三方运行依赖的锁定版本、声明许可和可用许可证正文见[THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md)。更新依赖后运行`npm run notices`重新生成。

## 本次整理的审计结果

2026年12月16日执行npm审计：

- `npm audit --omit=dev --json`：运行依赖报告0项漏洞。
- `npm audit --json`：全依赖报告6项，含2项critical、1项high、3项moderate，涉及Vitest、Vite及其测试、开发工具链依赖。
- 审计提示的完整修复涉及Vite、Vitest大版本升级，当前发布整理未自动执行强制升级。

以上是当次注册表审计结果，会随公告与锁文件改变；0项报告不能视为没有任何安全问题。开发工具的公告也不能直接推断现有静态站点已经遭到利用。

后续应另开依赖升级PR，升级相关工具、重新安装并验证数学测试、构建、音频、页面与Node版本兼容性。使用期间开发与预览服务仅绑定本机，不开启面向公网的测试UI服务。

可重复执行：

```bash
npm audit --omit=dev
npm audit
npm run check
```

CI中审核运行依赖并将结果作为检查；全依赖审计以独立的非阻断步骤显示，避免隐藏现有开发依赖问题。
