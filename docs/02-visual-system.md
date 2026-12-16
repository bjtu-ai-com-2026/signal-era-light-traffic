# 精密示波器视觉与组件工艺手册（02-visual-system）

> 本手册将美学要求落地为**可直接编码的像素、色值、栅格、SVG 与动效规格**，杜绝泛泛而谈的“赛博炫酷”，确保最终网页达到工业仪器级精致度。

---

## 1. 配色令牌（CSS Variables / Tailwind 约定）

在 `src/index.css` 中定义语义化变量：

```css
:root {
  /* 机壳与层次 */
  --bg-chassis: #070b12;        /* 最底层机箱背景 */
  --bg-panel: #0e1522;          /* 控制台与侧栏卡片 */
  --bg-panel-elevated: #141e30; /* 悬浮元素/弹窗 */
  --bg-scope: #050a10;          /* 示波器内嵌深屏 */

  /* 边界与网格 */
  --border-subtle: rgba(148, 163, 184, 0.16);
  --border-active: rgba(34, 211, 238, 0.45);
  --grid-minor: rgba(56, 189, 248, 0.075);
  --grid-major: rgba(56, 189, 248, 0.20);

  /* 信号光学色 */
  --trace-cyan: #22d3ee;        /* 主信号 CH1 */
  --trace-emerald: #34d399;     /* 锁相 / 达标 / 安全区 */
  --trace-amber: #fbbf24;       /* 参考虚线 / 警告 / 预算线 */
  --trace-crimson: #fb7185;     /* 噪声 / 混叠 / 红区 / BOSS */
  --trace-violet: #a78bfa;      /* 《通信之外》人文标识 */

  /* 文本层 */
  --text-primary: #f1f5f9;
  --text-secondary: #94a3b8;
  --text-muted: #64748b;
}
```

---

## 2. 排版与双语仪器标签规范

* **标题层级**：
  * 主屏大标题：`clamp(2rem, 3.6vw, 3.1rem)`，字重 `700`，紧字距 `tracking-tight`，中文主标题搭配上方微型全大写英文等宽编号（如 `CH.03 // CONTINUOUS PHASE MODULATION`）。
  * 仪器面板小标题：`11px–12px`，全大写等宽字体，`tracking-[0.14em]`，颜色 `--text-muted`。
* **数值零抖动红线**：
  * 所有动态参数值（Hz、kHz、dB、%、bit/s、伴随式）**必须**应用 `font-mono tabular-nums`，固定小数位（`.toFixed(1)` 或 `.toFixed(2)`）和固定宽度容器，拖动滑块时绝不允许周边元素发生哪怕 1px 的横向位移。

---

## 3. 标志性组件做工细节

### 3.1 精密示波器外壳（`OscilloscopeCanvas`）
* 外框：`bg-[#050A10] border border-slate-700/60 rounded-xl shadow-[inset_0_2px_20px_rgba(0,0,0,0.85)] relative overflow-hidden`。
* 内部四角精密校准字样（`text-[10px] font-mono text-slate-500/80 pointer-events-none select-none`）：
  * 左上：通道标识 + 彩色发光小圆点（如 `● CH1 · TIME DOMAIN`）
  * 右上：触发/采样读数（如 `TRIG: AUTO · 60 FPS`）
  * 左下/右下：坐标轴量纲（如 `X: f·Tb` / `Y: 10 dB/div`）
* 电子束辉光封装 helper（`drawPhosphorPath(ctx, points, color, options)`）：
  * 第一遍：`strokeStyle = color`, `globalAlpha = 0.20`, `lineWidth = 6`, `lineCap = 'round'`, `lineJoin = 'round'`
  * 第二遍：`strokeStyle = color`, `globalAlpha = 1.0`, `lineWidth = 1.8`
  * 参考虚线：`setLineDash([6, 5])`，颜色 `--trace-amber`，`lineWidth = 1.4`

### 3.2 仪器推子滑块（`ControlSlider`）
* 自定义 CSS 覆盖默认 range 样式：
  * 轨道高度 `4px`，深槽底色 `#1E293B`，左侧填充高亮渐变至当前游标（根据是否超标动态变色：正常青色、达标绿色、告警红色）；
  * 游标拇指：`14px × 18px` 圆角精密拨片，深色金属边框 + 中央 1 条 `2px` 发光细刻线；
  * 当「大师锦囊」激活时，在滑块轨道下方/背景精准渲染一段半透明绿色「推荐区间高亮带（Target Zone）」，视觉极其直观！

### 3.3 物理 LED 状态指示灯（`StatusLed`）
* 尺寸 `8px × 8px` 圆点 + 对应颜色微光晕（`box-shadow: 0 0 8px currentColor`）：
  * `pass`：`#34D399`（常亮）
  * `warn`：`#FBBF24`（常亮）
  * `fault`：`#FB7185`（柔和呼吸脉冲 `1.4s`）
  * `idle`：`#334155`（熄灭态）

### 3.4 BOSS 战状态头（`BossHeader`）
* 左侧：告警红色图标 + BOSS 中英文名 + 简短危机描述（不超过 1 行）。
* 中央：分段式仪器护盾条（例如 10 格精密光柱，而非廉价红长条），每满足一项指标或完成一次有效攻击，护盾格伴随清脆音效熄灭。
* 右侧：3 枚实时达标条件芯片（每枚带 `StatusLed` + 简明条件，如 `泄漏 ≤ -25 dB`、`恒包络`、`h ≥ 0.5`）+ 「大师锦囊」按钮。

---

## 4. 五位通信大师定制 SVG 线条肖像规范（`src/data/portraits.tsx`）

绝不使用外部图片链接或简陋字母圆圈！为每位大师绘制 `viewBox="0 0 96 96"` 的统一**示波器圆环准星 + 几何特征线条版画肖像**（采用青/绿/紫双色细线条 + 微妙扫描纹理，保证精致辨识度）：

1. **John R. Pierce**（主色 `#22D3EE`）：外圈示波刻度环 + 复古黑框眼镜轮廓与儒雅侧影线条 + 背景点缀**五线谱正弦谐波曲线**与一颗**微型卫星轨道弧**。
2. **Edwin H. Armstrong**（主色 `#FBBF24`）：外圈无线电频率刻度盘 + 1930 年代工程师领结与果敢轮廓线条 + 背景点缀**无线电发射塔与疏密变化的 FM 调频波**。
3. **Subbarayan Pasupathy**（主色 `#34D399`）：外圈刻度环顶部微字 `RADAR` + 温和微笑的教授眼镜轮廓线条 + 背景点缀**丝滑无折角的连续相位正弦树**与轻盈音符/书页元素。
4. **Richard Hamming**（主色 `#60A5FA`）：外圈二进制点阵刻度 + 学者轮廓与锐利眉眼线条 + 背景点缀**三个相互咬合的发光校验圆（汉明文氏图）**。
5. **Claude Shannon**（主色 `#A78BFA`）：外圈刻度环 + 灵动卷发与嘴角含笑的轮廓线条 + 背景点缀**三颗抛球杂耍抛物线轨迹**与 `0 / 1` 比特流符号。

---

## 5. 全通关「铁戒指荣誉勋章」PNG 构图规范（`src/engine/badgeCanvas.ts`）

使用离屏 Canvas 绘制 `1200 × 675`（16:9 高清，适合微信朋友圈与天池论坛展示）：
* **底板**：`#070B12` 深空仪器底 + 细腻微弱示波器坐标网格 + 外周双层精细工业边框（四角带 `+` 校准十字线）。
* **顶部栏**：`SIGNAL ERA · LIGHT TRAFFIC // IRON RING COMMEMORATIVE CERTIFICATE` + 颁发日期。
* **左主视觉**：一枚用精密几何线条与金属光泽渐变绘制的**多面锤纹铁戒指（Iron Ring）徽标** + 环绕其外的连续相位 MSK 金/青双色波形光带。
* **右信息区**：
  * 玩家署名（大号清晰显示，如 `EXPLORER: 张三`）；
  * 通关宣言（源自 Pasupathy《玛莎的孩子们》）：*“既为自己成为工程师而自豪，又始终保持谦逊与责任。”*
  * 5 枚微型大师徽章横排（Pierce / Armstrong / Pasupathy / Hamming / Shannon，标出通关状态）；
  * 底部印刻一句大师原著金句（如 *"To find humour in the subject most dear to you is an expression of your love for it."*）及项目标识。

---

## 6. 首屏免滚动黄金比例（Desktop `1280×720` 以上基准）

* 顶栏：`56px`
* 主体容器：`h-[calc(100vh-56px)]`（最小高度 `640px`，超窄屏退化为自然滚动）
* 左主区（67%）：
  * 阶段步进/BOSS 头：`~84px`
  * 示波器画布区：`flex-1 min-h-[260px]`（双屏关卡按 `50% / 50%` 均分）
  * 底部精密控制台：`~148px`（清晰 2 列或 3 列网格排列滑块与按钮）
* 右导师区（33%）：
  * 大师身份卡：`~88px`
  * 对话消息流：`flex-1 overflow-y-auto`
  * 快捷追问芯片 + 输入框：`~128px`

> 这样在 `1280×720` 笔记本屏幕上打开任意一关，**无需滚动鼠标滚轮，一眼就能同时看到示波器、全部滑块、BOSS 指标和右侧大师对话！**
