# 《信号纪元 · Light Traffic》Qoder 分阶段开发指令包（直接复制使用）

> **使用说明**：
> 1. 用 **Qoder** 打开你的新建项目目录，先将设计文档 [signal-era-design-20261129.md](./signal-era-design-20261129.md) 复制到项目内的 `docs/design.md`。
> 2. **切忌把整份文档一次性让 Qoder 一口气全写完**（容易偷工减料或公式失真）。请严格按下面 **Prompt 1 → Prompt 5** 的顺序分步推进，每完成一步先 `npm run dev` 在浏览器亲手试玩验收，再贴下一段 Prompt！
> 3. **保底策略**：跑完 **Prompt 1 → 3** 后，今晚就立刻先执行一次 **Prompt 5** 部署到 Qoder Sites 拿到公开链接，再继续冲 **Prompt 4**（后两关）和 **Prompt 6**（可选实时大模型）。

---

## Prompt 1：搭建暗色示波器主框架 + 公共引擎 + 首页星图（建议成员 A 先跑通）

```text
请先完整阅读 docs/design.md，严格按照其中的技术架构与视觉规范，初始化并搭建《信号纪元 · Light Traffic》的基础工程（不要急着实现全部 5 关具体实验，先把公共底座和视觉质感做到极致）：

1. 初始化 React 18 + TypeScript + Vite + Tailwind CSS + lucide-react 项目，确保 `npm run build` 可输出纯静态 dist/。
2. 视觉体系（Dark Oscilloscope Lab）：
   - 全局暗色精密仪表盘风格（背景 #0B0F17、卡片 #131A26、边框 #233044、示波器青 #22D3EE、荧光绿 #34D399、琥珀黄 #FBBF24、告警红 #FB7185、紫罗兰 #A78BFA）。
   - 数值、频率、公式、读数全部使用等宽字体（font-mono tabular-nums）。
   - 为 5 位通信大师（Pierce / Armstrong / Pasupathy / Hamming / Shannon）设计统一的定制内联 SVG 示波器线条风矢量肖像（src/data/portraits.tsx），绝不使用任何外部图片 URL。
3. 公共引擎与组件：
   - src/engine/audio.ts：封装 WebAudio 安全音频管理器（用户手势解锁 AudioContext、多谐波叠加合成器、高斯白噪声混音器、切关或静音时用 linearRampToValueAtTime 平滑淡出防爆音）。
   - src/components/OscilloscopeCanvas.tsx：封装支持 devicePixelRatio 与 ResizeObserver 的高清暗色示波器网格画布外壳。
   - src/components/TopBar.tsx：顶栏含返回星图、5 关自由跳转胶囊（评审直通，不锁关）、阶段进度条、全局静音按钮、以及「AI 导师模式设置抽屉」（清晰展示当前运行「本地状态感知引擎（零配置免登录）」，并预留可选输入自定义 API Endpoint / Key 切换远程大模型模式）。
   - src/types/mentor.ts 与 src/mentors/：实现 MentorProvider 抽象接口（含 SimulationSnapshot 参数快照）、LocalReactiveMentor 底座与 RemoteLLMMentor 预留适配类。
   - src/components/MentorPanel.tsx：右侧大师对话栏（大师卡片 + 状态感知气泡 + 快捷追问芯片 + 底部提问框）。
   - src/components/BeyondCommModal.tsx：通关解锁的《通信之外》人文档案卡弹窗。
4. 首页（Landing 信号星图）：
   - 背景有低透明度丝滑流动的连续相位正弦波 Canvas 动效。
   - 中央展示 5 个大师关卡星图节点（支持 localStorage 记录通关进度）+ 主按钮「启动示波器 · 进入第 1 关」。
5. 5 个关卡先创建占位组件目录 src/levels/ch1-pierce ~ ch5-shannon，确保整站编译无错、点击任意关卡可进入统一工作台。

完成后请运行 `npm run build` 自检并列出已完成的文件清单。
```

---

## Prompt 2：实现第 1 关（Pierce 频谱发声）与第 2 关（Armstrong 噪声与调频）

```text
请参照 docs/design.md 第 5.3 节规格，完整实现 src/engine/dsp.ts 中对应的数学算法，以及第 1 关（src/levels/ch1-pierce）和第 2 关（src/levels/ch2-armstrong），确保两关都具备真实可听的 WebAudio 声音交互、60fps 流畅示波器与状态感知大师点拨：

【第 1 关 · John R. Pierce：《音乐的骨架 / Anatomy of Sound》】
- 前置 1-1（谐波拼图）：基频 440 Hz，5 根谐波滑块 A1~A5，Canvas 上栏实时绘制合成时域波形（叠加目标虚线）、下栏绘制 FFT/谐波柱状图；提供「试听我的音色」与「试听目标乐器」WebAudio 按钮，余弦相似度 ≥ 92% 过关。
- 前置 1-2（奈奎斯特采样陷阱）：信号最高频率 f_max = 800 Hz，拖动采样率 fs (400~3200 Hz)，画出原始连续波、发光采样点与重建波形；fs < 1600 Hz 时高亮混叠红灯，Pierce 立即触发混叠幽默提示；拉至 ≥ 1600 Hz 并锁定过关。
- BOSS 战（频谱迷雾怪）：联合调节采样率 fs、低通截止频率 fc 和关键谐波补偿，击败失真与混叠（相似度 ≥ 90% 且无混叠破盾），提供「大师锦囊」防卡死。
- 通关解锁 Pierce《通信之外》人文档案卡（科幻笔名 J. J. Coupling、晶体管命名、《音乐声音的科学》）。

【第 2 关 · Edwin H. Armstrong：《风暴中的清泉 / Clear Signal in the Storm》】
- 开场引用《魔鬼辞典》噪声定义。
- 前置 2-1（AM 的脆弱性）：拖动雷暴噪声强度，实时看到 AM 包络变形，并可通过 WebAudio 真实听见叠加白噪声后的沙沙声。
- 前置 2-2（FM 以宽换噪与门限效应）：严格采用公式 B_FM = 2*(beta+1)*fm、门限以上 SNR_o = 1.5 * beta^2 * gamma（对比 AM 的 1/3 * gamma），并在解调输入 SNR_i < 10 dB 时模拟陡峭门限崩溃曲线；提供 AM / FM 一键实时听觉对比。
- BOSS 战（雷暴干扰源）：给定最大带宽预算与发射功率预算，玩家必须切至 FM 并平衡发射功率和 beta，同时满足「带宽不超标」「未跌破 FM 门限」「输出 SNR ≥ 26 dB」三盏绿灯破盾。
- 切关或离开页面时必须自动淡出停止 WebAudio，防止声音串台。

完成后请运行 `npm run build` 检查无 TypeScript 报错。
```

---

## Prompt 3：实现核心高光第 3 关（Pasupathy：回文彩蛋 + 部分响应眼图 + MSK 连续相位）

```text
请参照 docs/design.md 第 5.3 节第 3 关的精确规格，打造全作最核心的高光章节 src/levels/ch3-pasupathy（驻关大师：Subbarayan Pasupathy）：

1. 开场互动彩蛋（致敬 Light Traffic 1986 专栏）：
   - 顶部或开场卡片中内嵌一个精致的交互式回文小玩具：显示 `R - A - D - A - R`（可切换 `R O T O R` / `L E V E L`），点击「对称翻转」按钮时字符沿中心轴对称镜像闪光，引出对称性与连续性之美。
2. 前置 3-1（部分响应 / 相关编码，1975 经典论文）：
   - 在 Canvas 中实时绘制理想低通 / 升余弦滚降（可调滚降系数 alpha 与定时抖动）以及第 I 类双二进制部分响应 H(D) = 1 + D 的多码元叠加波形与【眼图 Eye Diagram】。
   - 展示如何在不突破极限带宽的情况下“化码间串扰为己用”，生成清晰的 3 电平眼图。
3. 前置 3-2（QPSK vs MSK 连续相位对决，1979 经典论文）：
   - 顶部给出一串 8-bit 可点击翻转 0/1 的比特序列（玩家改任意比特，下方波形与相位图实时重算！）。
   - 双屏联动 Canvas：
     * 上屏：时域载波波形 + 相位格图（Phase Trellis）。选择 QPSK 时在比特翻转处用红色警告圈标出 180° 相位突变；切至 MSK（h = 0.5）时相位呈丝滑连续折线（每比特 ±π/2）。
     * 下屏：对数坐标功率谱密度 PSD（dB），严格使用精确公式：
       - QPSK: 2 * sinc^2(2 * f * Tb)（按 f^-2 衰减）
       - MSK: (16 / pi^2) * (cos(2*pi*f*Tb) / (1 - 16*f^2*Tb^2))^2（按 f^-4 急速滚降，注意处理 f = ±1/(4*Tb) 处的 0/0 可去奇点！）
     * 肉眼清晰对比 MSK 旁瓣比 QPSK 低十几 dB 的震撼差异。
4. BOSS 战（邻道挤兑墙 / Adjacent-Channel Crunch）：
   - 频谱图左右两侧亮起红色「高优先级邻道禁区墙」。
   - 玩家需在 QPSK / FSK(可调 h) / MSK(h=0.5) 与脉冲成形参数间调整，同时满足「带外邻道泄漏 ≤ -25 dB」「恒包络无相位跳变」「正交可解调（h ≥ 0.5）」三个条件击破 BOSS。
   - Pasupathy 根据当前参数实时给出精准幽默提示（如选 QPSK 吐槽“180° 高速急刹车把能量全溅到隔壁车道了”）。
5. 通关解锁 Pasupathy《通信之外》人文档案卡，展示多伦多大学时间线、1975 & 1979 经典论文、以及名句："To find humour in the subject most dear to you is an expression of your love for it."

完成后请运行 `npm run build` 检查，确认无报错、无 NaN（特别检查 MSK 公式奇点处数值连续性）。
```

---

## Prompt 4：实现第 4 关（Hamming 纠错）、第 5 关（Shannon 极限）与铁戒指结业勋章

```text
请参照 docs/design.md 完成最后两关与全通关情感收尾仪式：

【第 4 关 · Richard Hamming：《冗余的奇迹 / The Miracle of Redundancy》】
- 前置 4-1（汉明距离几何）：绘制 3 位码字立方体（8 顶点投影，支持鼠标悬停/点击翻转比特），演示合法码字间距 d_min = 3 才能纠正 1 比特错误。
- 前置 4-2（汉明(7,4) 三圆文氏图校验盘）：
  - 位置编号 1..7（p1=1, p2=2, d1=3, p4=4, d2=5, d3=6, d4=7），三个发光半透明圆分别覆盖 (1,3,5,7)、(2,3,6,7)、(4,5,6,7)。
  - 玩家可改 4 位数据并观察校验位实时更新；点击「发射宇宙射线」随机翻转 1 位，出错的圆立刻变红，显示 3 位伴随式 (s4,s2,s1) 及对应十进制出错位置，玩家点击目标比特即可修复！
- BOSS 战（宇宙射线比特风暴）：连续 4 帧受损深空指令包，依据实时伴随式精准点击修复全部 4 帧（误码率归 0%）破盾。

【第 5 关 · Claude Shannon：《香农的游乐场 / Shannon's Playground》】
- 前置 5-1（不确定性与信息熵）：拖动偏心硬币概率 p (0.01~0.99)，实时绘制二元熵曲线 H(p) 并在 p=0.5 标出峰值 1 bit；下方附 4 符号概率分布对比等长编码与哈夫曼编码平均码长。
- 前置 5-2（香农极限沙盘）：拖动带宽 B 与信噪比 S/N，实时计算 C = B * log2(1 + S/N)，并在二维容量图上高亮「可靠通信区（绿）」与「物理禁区（红）」，标出 -1.59 dB 香农功率极限。
- BOSS 战（深空极限调度 & 突破香农墙？）：在功耗预算与噪声密度限制下调配带宽与功率使目标速率 R_target ≤ C 且功耗达标通关；【必做彩蛋】当玩家试图在容量不足时强行拉高传输速率闯入红区，弹出「香农骑独轮车抛球拦截」幽默提示彩蛋！

【全通关终极仪式：src/components/IronRingModal.tsx + src/engine/badgeCanvas.ts】
- 通关第 5 关（或星图底部解锁入口）弹出 Pasupathy《玛莎的孩子们》中的「工程师铁戒指仪式（Iron Ring Ritual）」短篇结语。
- 玩家输入自定义署名，Canvas 实时绘制一张高清（1200x675）暗色示波器风格《信号纪元 · 铁戒指荣誉勋章》PNG（含 5 位大师徽章点亮状态、玩家姓名、精选大师金句、波形装饰线），提供「一键下载 PNG 勋章」按钮！

完成后运行 `npm run build` 验证全局零错误。
```

---

## Prompt 5：部署到 Qoder Sites 公开站点（保底上线 & 最终发布）

```text
请先对整个项目做一次完整的发布前自检，然后通过 @sites 将当前项目部署到 Qoder Sites：
1. 运行 `npm run build` 确认构建成功且 dist/ 中无缺失资源、无控制台运行时报错。
2. 检查路由在静态托管下刷新不 404（推荐使用 Hash 或纯状态路由）。
3. 将静态构建产物发布到 Qoder Sites，并将访问权限设置为 Public（公开访问），输出最终可供评委直接打开的公网 URL。
```

---

## Prompt 6（可选冲刺加分项）：接入 Qoder 付费版 Server Function 真大模型实时对话

> 仅在 **前 5 关已完美上线且距离明天 16:00 仍有富余时间**、且你手头有通义千问（阿里云百炼 DashScope）等大模型 API Key 时使用！

```text
我们的前端 5 关已经稳定跑通。现在请利用 Qoder 付费版对 Server Functions 的支持，为《信号纪元 · Light Traffic》挂载真实的实时大模型导师接口（同时严格保留 LocalReactiveMentor 作为无网/超额时的自动降级兜底）：

1. 新增一个后端 Server Function（/api/mentor-chat），从 Qoder Sites 安全环境变量读取 `LLM_API_KEY`、`LLM_BASE_URL`、`LLM_MODEL`（兼容 OpenAI / 阿里云百炼 DashScope 格式），前端代码中绝不暴露任何 API Key。
2. 服务端接口接收 `{ mentorId, question, snapshot, history }`：
   - 根据 mentorId 加载对应大师的人设提示词（含原著梗与幽默语气）；
   - 将前端传来的当前关卡实时参数快照 `snapshot` 注入上下文，让大模型能够真正“看见”玩家此刻调错的采样率、调频指数或相位参数并做针对性教学启发；
   - 增加轻量防刷保护（单次输入长度限制 300 字、单回复 max_tokens 350）。
3. 更新 src/mentors/remoteLlmMentor.ts 默认请求 `/api/mentor-chat`；如果接口返回错误或超时（>8s），自动静默降级到 LocalReactiveMentor 返回精准回答，保证评委体验永远零报错。
4. 告诉我如何在 `/sites` 面板中添加上述环境变量，并重新部署上线。
```

---

## 附录：天池赛题论坛作品贴模板（明天 17:00 前发帖用）

> **标题建议**：`【StudyHack】《信号纪元 · Light Traffic》—— 复活 5 位通信史传奇大师，把《通信原理》变成能听能玩的示波器打 BOSS 实验室`

```markdown
### 一、作品简介与灵感来源
在上《通信系统原理》这门硬核专业课时，我和通信原理老师深聊过两个一直想实现的教育梦：
1. 能不能用 AI 把通信史上那些幽默风趣、热爱学科的大师（比如写了 14 年幽默专栏 *Light Traffic* 的 MSK 论文作者 S. Pasupathy、研究音乐声学的 J. R. Pierce、骑独轮车抛球的香农）“复活”，让他们继续把学科的乐趣传递给学生？
2. 能不能把抽象难啃的经典通信难题拆解成一个个前置小关卡和终极 BOSS，让学生不再死背公式，而是通过亲手调参、看波形、听声音，寓教于乐地攻克难关？

于是我们用 **Qoder** 将两个想法合二为一，打造了 **《信号纪元 · Light Traffic》**——一座浏览器里点开即玩、免登录的暗色示波器通信实验室。

### 二、在线体验链接（Qoder Sites 公开直达）
👉 **立即试玩**：`【在这里粘贴你的 Qoder Sites 公网链接】`
*(注：顶部提供「自由跳关评审通道」，无需注册或填写任何 API Key，打开即可任意体验全部 5 关；第 1、2 关建议打开电脑声音，直接听见谐波与 FM 抗噪对比！)*

### 三、核心特色与五大关卡展示
1. **双主线融合：数学工程逻辑 × 人类发现过程**
   * **第 1 关 · John R. Pierce（频谱与声音）**：WebAudio 实时合成谐波听辨乐器音色，亲手触发并消除奈奎斯特采样混叠。
   * **第 2 关 · Edwin Armstrong（噪声与调频）**：引入《魔鬼辞典》噪声哲思，真实听觉对比 AM 与宽带 FM 抗噪，亲历 FM 门限悬崖。
   * **第 3 关 · S. Pasupathy（部分响应 & MSK）★ 核心高光**：玩转 *Light Traffic* `RADAR` 回文彩蛋，实时观察部分响应眼图、QPSK 180° 相位突变 vs MSK 连续相位树与旁瓣 f⁻⁴ 极速衰减！
   * **第 4 关 · Richard Hamming（纠错编码）**：交互式汉明(7,4) 三圆文氏图校验盘，实战宇宙射线伴随式译码。
   * **第 5 关 · Claude Shannon（信息极限）**：信息熵与香农容量沙盘，强行超限触发「香农独轮车拦截」彩蛋！
2. **状态感知的“复活大师” + 可扩展 AI 架构**：
   * 驻关大师会实时读取你的波形/频谱参数，调错即刻以本人性格幽默点拨；底层解耦 `MentorProvider` 接口，支持纯前端零延迟运行，并支持无缝接入 Qoder Server Functions 大模型自由对话。
3. **通关人文仪式**：
   * 通关解锁全部 5 份《通信之外》人文档案卡，最后触发 Pasupathy 笔下的「工程师铁戒指宣誓仪式」，一键生成并下载专属高清 PNG 信号勋章！

*(在此插入 3 张核心界面截图/动图：① 第 1 关谐波发声示波器；② 第 3 关 Pasupathy MSK 连续相位与旁瓣对比；③ 通关铁戒指荣誉勋章)*

### 四、团队信息与 Qoder 使用体会
* **参赛赛道**：StudyHack（学习科研赛道）
* **团队成员**：`【填写你们 2–3 人的团队名与成员分工】`
* **Qoder 实践**：我们采用“YC Office Hours 设计文档驱动 + 统一关卡引擎 + 模块化并行开发”的方式，在 36 小时内借助 Qoder 快速完成了 5 套严谨的纯前端 DSP 数学仿真、WebAudio 实时合成、暗色示波器 Canvas 渲染与 Qoder Sites 一键公开部署。
```
