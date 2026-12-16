# 信号纪元 · Light Traffic

一个面向《通信系统原理》学习与复习的交互式概念实验原型。拖动参数、切换信号或点击比特，观察波形、频谱、奇偶校验和容量的变化，并通过启发线索、理解确认题与知识卡整理发现。

**[在线体验](https://signal-era-lab-1iwovcd5nso.qoder.zone/)** · [开发提示词](prompts/README.md) · [教学视频与制作文件](https://github.com/bjtu-ai-com-2026/communication-videos) · [参与改进](CONTRIBUTING.md)

## 可以探索什么

| 章节 | 人物线索 | 主要内容 |
| --- | --- | --- |
| 声音与采样 | John R. Pierce | 谐波合成、采样与混叠、低通滤波与采样率配合 |
| 风暴与调频 | Edwin H. Armstrong | AM/FM限幅器示意、卡森带宽、FM门限与链路调整 |
| 化干扰为艺术 | S. Pasupathy | 眼图、部分响应、相位轨迹、实时频谱与正交频移 |
| 三个圆的秘密 | Richard Hamming | 汉明距离、三圆奇偶检查、单比特纠错与双比特错误边界 |
| 信息与物理红线 | Claude Shannon | 硬币概率与二元熵、固定功率下的容量上限、资源预算 |

五章均可直接进入。当前包含10张核心知识卡、离线整理的人物资料与小关问答、学习进度保存，以及可在本地下载的1200×675铁戒指纪念图。音频需点击试听或开声按钮后启用。

当前版本默认纯前端运行，免登录、无需API Key。实时AI自由问答尚未在界面开放；代码保留可替换的导师接口。页面运行不依赖外部人物图链或在线字体。

## 快速开始

使用Node.js 24与npm；仓库包含依赖锁文件。首次下载或克隆源码后，在项目根目录执行：

```bash
npm ci
npm run dev -- --host 127.0.0.1
```

打开终端输出的本地地址，通常为`http://127.0.0.1:5173/`。需要安装依赖时联网；默认教学体验不调用远程模型服务。不要直接双击`index.html`或把开发服务暴露到公网。

完整检查与生产预览：

```bash
npm run check
npm run preview -- --host 127.0.0.1
```

`check`依次执行类型检查、单元测试和静态构建；生产文件位于`dist/`。静态托管使用Hash路由和相对资源路径，详细设置见[部署说明](docs/DEPLOYMENT.md)。

## 项目结构

```text
src/
  components/     工作台、知识卡、导师抽屉和通用控件
  data/           章节、知识卡与每小关问答
  engine/         DSP纯函数、Canvas绘图与Web Audio
  levels/         五章交互、教学流程与实验记录
  mentors/        本地导师与可替换的远程接口
  state/          全局状态、进度存储和Hash路由
  types/          TypeScript类型与状态辅助函数
public/portraits/ 五张本地人物插画
docs/             使用、开发、模型与历史设计说明
prompts/          用户需求整理、Gemini设计与Qoder分阶段提示词
.github/          自动检查和协作模板
```

技术栈为React 18、TypeScript、Vite、Tailwind CSS、lucide-react与Vitest，波形与音频使用浏览器原生Canvas、SVG和Web Audio API。没有数据库或必需的后端服务。

## 如何参与

欢迎提交问题复现、数学纠正、交互改进和无障碍优化。修改前请阅读[贡献指南](CONTRIBUTING.md)和[模型说明](docs/MODEL-NOTES.md)。数学或教学结论的修改应附依据，并用能复现问题的测试或实验验证。

本项目由原型逐步迭代而来。历史规格中的关卡数量、评级和布局可能已经变化；当前实现与新文档的适用关系见[文档索引](docs/README.md)。

## 后续改进

欢迎一起改善眼图与正交性的入门引导、知识验证和浏览器体验。部分声音采用教学示意，FM门限以下使用经验模型，具体实现见[模型说明](docs/MODEL-NOTES.md)。

五张人物插画由项目作者与Gemini共同制作。开发过程中使用的需求和提示词也一并分享，见[提示词目录](prompts/README.md)。

## 许可

原创代码、文档和人物插画采用[MIT许可证](LICENSE)，欢迎学习、修改和分享。第三方依赖保留各自许可，见[第三方声明](THIRD_PARTY_NOTICES.md)。
