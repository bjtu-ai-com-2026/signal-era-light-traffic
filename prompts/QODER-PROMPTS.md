# 《信号纪元 · Light Traffic》高工艺 Qoder 分阶段指令包（Fun-First 升级版）

> **核心理念**：**先好玩上头，再悟透原理（Fun First, Teach Through Play）** + 工业示波器质感 + 教科书级数学严谨度。
> **协作工作流**：
> 1. 用 **Qoder** 打开 `F:\信号纪元`（自动加载 `AGENTS.md` 与 `.qoder/rules/` 三份规则）。
> 2. 每次**只发送下面的一段 Prompt**，Qoder 跑完自检后回来找我验收（对照 `docs/05-qa-acceptance.md` 严格查源码、跑测试、审趣味性与做工）。
> 3. **保底策略**：验收完 **Prompt 1 → 2 → 3** 后，今晚立刻先执行一次 **Prompt 5** 部署保底 Qoder Sites 公开链接，再继续冲 **Prompt 4** 与可选 **Prompt 6**！

---

## Prompt 1：打造暗色示波器底座 + Game Juice 音效/成就系统 + 5 大师肖像 + 首页星图

```text
请先完整阅读项目根目录的 AGENTS.md，以及 .qoder/rules/ 下的全部 3 份规范（game-feel.md、visual-craft.md、dsp-audio-standards.md），还有 docs/01-design-spec.md 和 docs/02-visual-system.md。

现在进入【阶段 1：高工艺框架 + 游戏爽感（Game Juice）底座搭建】。核心目标是做出“第一眼就像精致科幻科学游戏、而不是枯燥课件”的工业级基础引擎：

1. 项目初始化（在当前根目录初始化，完整保留 AGENTS.md、.qoder/、docs/、prompts/）：
   - React 18 + TypeScript (strict: true) + Vite + Tailwind CSS + lucide-react + Vitest。
   - 路由采用纯状态管理或 Hash，确保 Qoder Sites 静态托管刷新绝不 404。
2. 精密示波器视觉与反说教美学（严格落实 visual-craft.md 与 game-feel.md）：
   - 在 src/index.css 定义全部暗色仪器 CSS 变量、定制金属/荧光推子滑块、160ms 受击微震动动效（animate-impact）、漂浮战果文字动画（animate-float-up）。
   - 严禁廉价紫粉渐变背景、严禁原生丑陋 range 滑块、严禁在专业按钮标题中滥用 Emoji、所有动态数字必须 font-mono tabular-nums 且零横向抖动。
3. 音频与游戏爽感（Game Juice）核心引擎：
   - src/types/game.ts：定义 5 关进度、`S/A/B` 评级体系、5 枚隐藏彩蛋徽章（sound-tuner / cliff-explorer / palindrome-solver / zero-error-defuser / unicycle-stopper）及 localStorage 持久化状态。
   - src/types/mentor.ts 与 src/mentors/：严格落实 MentorProvider 契约（含 SimulationSnapshot 参数快照）、录入 docs/04-humanities-corpus.md 中 5 位大师完整性格台词/快捷追问/《通信之外》档案卡；默认 LocalReactiveMentor 零配置秒回，RemoteLLMMentor 预留接口并带 8s 超时无感降级。
   - src/engine/audio.ts：WebAudio 安全音频引擎单例，必须同时具备：
     * 连续信号合成（多谐波音色合成器 + 实时高斯白噪声混音器，30-40ms 平滑淡入淡出防爆音，总增益 <= 0.28，切关 stopAll 秒静音）；
     * 游戏反馈微音效模块 `sfx`：`tick()`、`lockIn()`、`hitBoss()`、`combo(step)`（随连击递增音高）、`alarm()`、`victory()`（全部由 WebAudio 轻量合成，零外部音频文件，受全局静音开关控制）。
4. 标志性公共组件：
   - src/data/portraits.tsx：为 5 位大师手绘精致的 `viewBox="0 0 96 96"` 示波器准星双色线条 SVG 肖像（体现各自科学特征，严禁外链图片）。
   - src/components/OscilloscopeCanvas.tsx：高分屏 DPR 锐利示波器外壳 + 专业栅格刻度 + 四角校准字样 + 双遍荧光束 drawPhosphorPath helper + 支持受击微震动与屏幕内漂浮战果标签（如 `LOCKED!`、`FM IMMUNE!`）。
   - src/components/ControlSlider.tsx：精密推子滑块 + 推荐区间高亮带（Target Zone，供大师锦囊使用）+ 等宽定宽读数。
   - src/components/StatusLed.tsx、BossHeader.tsx（10 格分段式精密护盾光柱 + 实时达标 LED + 大师锦囊按钮）、AchievementToast.tsx（解锁隐藏彩蛋时的优雅滑入提示条）。
   - src/components/TopBar.tsx（56px 顶栏：星图返回 / 5 关自由切关胶囊不锁关 / 彩蛋收集计数 / 全局静音 / AI 导师模式抽屉）、MentorPanel.tsx、BeyondCommModal.tsx（含 S/A/B 评级展示）。
5. 首页星图（src/components/StarMapLanding.tsx）与 5 个解耦关卡目录：
   - 低透明度 60fps 流动连续相位正弦波背景 + 5 节点星图连线（展示每关通关状态与 S/A/B 徽章 + 底部隐藏彩蛋收集槽）+ 醒目主按钮「启动示波器 · 开启信号冒险」。
   - src/levels/ch1-pierce ~ ch5-shannon 创建接口统一的占位组件，确保 1280×720 桌面端工作台首屏紧凑免大幅滚动。

完成后请运行 `npx tsc --noEmit && npx vitest run && npm run build`（含至少 1 个本地引擎基础测试），全部零报错后汇报结果。
```

---

## Prompt 2：实现 DSP 数学底座与前两关高爽感玩法（Ch1 Pierce 声波炮 + Ch2 Armstrong 雷暴闪电战）

```text
请先阅读 .qoder/rules/game-feel.md、docs/03-dsp-math-spec.md（第 1、2 关公式与测试向量 T1–T4）以及 docs/04-humanities-corpus.md（Pierce 与 Armstrong 语料）。

现在进入【阶段 2：DSP 数学库 + 第 1 关（Pierce）+ 第 2 关（Armstrong）】。要求兼顾“第一秒就上头的游戏爽感”与“教科书级严谨公式”，杜绝大段说教文字墙（任务指引控制在 1–2 句短指令）：

1. 在 src/engine/dsp.ts 实现第 1、2 关全部纯函数，并在 src/engine/__tests__/dsp.test.ts 写全并跑通 T1–T4 全部单元测试向量。
2. 完整实现第 1 关（src/levels/ch1-pierce · 乐器声波冒险）：
   - 前置 1-1（乐器调音台）：基频 440 Hz，5 根谐波精密推子，双屏示波器（上屏实时波形 + 目标琥珀虚线，下屏谐波频谱柱）。配备「试听我的音色」与「试听目标乐器」WebAudio 按钮；余弦相似度 ≥ 92% 且基波 ≥ 0.4 时触发 `sfx.lockIn()` + 浮字 `HARMONICS LOCKED!`；若一次达到 ≥ 97% 额外解锁隐藏彩蛋 `sound-tuner`（声学调音师）！
   - 前置 1-2（抓捕幽灵波）：f_max = 800 Hz，拖动采样率 fs (400–3200 Hz) 看原始连续波、发光采样点与重建波；当 fs < 1600 Hz 时故意呈现醒目的红色“低频幽灵折叠波”并触发 `sfx.alarm()` 与 Pierce 幽默警告；拉至 ≥ 1700 Hz 锁定过关。
   - 活体 BOSS 战（频谱迷雾怪）：画布中渲染一团随高频噪声动态尖刺抖动的「音魔」干扰波形。玩家调节采样率 fs、低通截止频率 fc 与谐波补偿，达成 3 盏绿灯后点击「发射共振声波炮」——触发声波命中动效、示波器微震动、`sfx.hitBoss()` 与护盾碎裂，将杂乱尖刺净化为柔和弦乐旋律！按表现颁发 S/A/B 评级并弹出 Pierce《通信之外》档案卡。
3. 完整实现第 2 关（src/levels/ch2-armstrong · 电磁雷暴防御战）：
   - 开场用醒目卡片展示《魔鬼辞典》噪声妙语。
   - 前置 2-1（雷电听觉挑战）：点击「召唤雷暴」/拖动噪声强度，亲眼看到 AM 包络撕裂毛刺并按住试听真实白噪声刺耳冲击。
   - 前置 2-2（走钢丝 · 门限悬崖）：实时绘制带宽占用条 + 输入-输出 SNR 门限曲线（红线标出 10 dB 悬崖），提供 **AM / FM 一键切换真实听觉对比**！如果玩家手痒把 beta 拉太大跌破 10 dB 悬崖，立刻触发爆裂噪声告警与 Armstrong 提醒，并在重新拉回安全区后解锁隐藏彩蛋 `cliff-explorer`（悬崖探险家）！
   - 活体 BOSS 战（雷暴干扰源）：每隔约 3.5 秒，示波器屏幕真的划过一道炫酷的锯齿形「电磁闪电」并伴随微震动！
     * 处于 AM 模式或跌破门限时，闪电击中波形爆出红光与 `SIGNAL CORRUPTED!`；
     * 切换 FM 并在预算内（基线 15 dB、功率 ≤ 7 dB、卡森带宽 ≤ 200 kHz、输出 SNR ≥ 34 dB 且高于门限）锁定护盾后，闪电劈在信号上直接被绿色光盾弹开，浮现 `FM IMMUNE! +20dB` 并反击击破 BOSS 护盾！
4. 严查 WebAudio 安全：组件卸载/切关时立即平滑淡出停音，绝无爆音和后台串音。

完成后运行 `npx tsc --noEmit && npx vitest run && npm run build`，全部通过后汇报结果。
```

---

## Prompt 3：打造全作灵魂高光第 3 关（Pasupathy：回文机关 + 眼图保卫战 + 比特钢琴 MSK 激光突围）

```text
请先精读 .qoder/rules/game-feel.md、docs/03-dsp-math-spec.md（第 3 关公式与 T5–T7 测试向量）以及 docs/04-humanities-corpus.md（Pasupathy 完整语料）。

现在进入【阶段 3：全作核心高光第 3 关（Subbarayan Pasupathy）】。既要玩起来极具爽感与仪式感，又要做到让通信原理教授一眼惊叹的数学精度：

1. 在 src/engine/dsp.ts 实现第 3 关全部纯函数，并在 dsp.test.ts 补全并跑通 T5–T7 单元测试（严防 sinc(0)、升余弦奇点以及 MSK 在 u = ±0.25 处的 0/0 可去奇点，精确返回 1.0，绝无 NaN！）。
2. 完整实现 src/levels/ch3-pasupathy：
   - 【Light Traffic 回文解谜玩具】：内嵌在开场/顶部的精致交互机关，显示 `R - A - D - A - R`（可切换 `R O T O R`、`L E V E L`），点击「对称翻转」时字符沿荧光对称轴镜像翻转并伴随 `sfx.tick()`；玩家完成翻转体验立刻解锁隐藏彩蛋 `palindrome-solver`（回文解谜者）！
   - 前置 3-1（眼图保卫战 · 1975 相关编码论文）：用真实多码元脉冲叠加绘制高清示波器【眼图 Eye Diagram】+ 频谱带宽红线。玩家先拖动定时抖动把理想低通的眼图“震糊”，再一键切换「双二进制部分响应 1+D」，亲眼见证带宽紧锁 1/(2T) 的同时，三只晶莹发光的“眼睛”稳稳睁开（`sfx.lockIn()` + `ISI TAMED!`）！
   - 前置 3-2（比特钢琴 × MSK 连续相位 · 1979 论文）：
     * 顶部是一排 8 个高质感发光「比特按键」（0/1 拨动开关，点击伴随不同音高的轻脆音符并实时重算波形！）；
     * 上屏：时域载波 + 相位格图（Phase Trellis）。QPSK 模式下在比特翻转处用脉冲红圈 + 警示火花标出 180° 相位急刹车；切至 MSK（h = 0.5）瞬间变为丝滑连续的荧光折线！
     * 下屏：对数坐标 PSD（0 dB 至 -55 dB），叠加 QPSK 虚线与 MSK 荧光实线，直观标出 f⁻² vs f⁻⁴ 的巨大旁瓣压制落差。
   - 活体 BOSS 战（邻道挤兑墙 / Adjacent-Channel Crunch）：
     * 频谱图 u >= 1.35 两侧绘制带呼吸红光和激光纹理的「邻道禁区红墙」，标出 `-25 dB` 警戒线；
     * 当选 QPSK 或不当调制指数 h 时，高翘的旁瓣持续“撞击”红墙迸出红色告警火花与警报提示；
     * 玩家切至 MSK 并将调制指数稳在正交甜蜜点（h ≥ 0.5 且带外泄漏 ≤ -25 dB，恒包络无跳变），三盏绿灯全亮，点击发射「连续相位穿透束」震碎两侧红墙，触发 `sfx.victory()`、颁发 S/A/B 评级并弹出 Pasupathy 完整《通信之外》人文档案卡（含 *"To find humour in the subject most dear to you is an expression of your love for it."* 原句）。

完成后运行 `npx tsc --noEmit && npx vitest run && npm run build`，确保 T1–T7 全部通过。
```

---

## Prompt 4：完成高爽感拆弹第 4 关（Hamming）、独轮车彩蛋第 5 关（Shannon）与铁戒指荣誉勋章

```text
请先精读 .qoder/rules/game-feel.md、docs/03-dsp-math-spec.md（第 4、5 关公式与 T8–T10 测试向量）、docs/02-visual-system.md 第 5 节（铁戒指勋章规范）以及 docs/04-humanities-corpus.md（Hamming、Shannon 与铁戒指仪式文案）。

现在进入【阶段 4：第 4 关（Hamming 宇宙拆弹）+ 第 5 关（Shannon 游乐场与独轮车彩蛋）+ 全通关铁戒指 PNG 荣誉勋章】：

1. 在 src/engine/dsp.ts 补全第 4、5 关全部纯函数，并在 dsp.test.ts 补齐并跑通 T8–T10（T8 必须遍历验证汉明(7,4) 位 1..7 全部单错精确定位与无损修复！）。
2. 完整实现第 4 关（src/levels/ch4-hamming · 宇宙射线拆弹行动）：
   - 前置 4-1（翻转立方体）：精致的 3-bit 等轴测交互立方体，可切换合法码距（d_min = 1/2/3），点击翻转顶点直观体验“码距 ≥ 3 才能唯一纠错”。
   - 前置 4-2（三圆拆弹训练）：大尺寸发光 SVG/Canvas 三圆文氏图（圆1: 1,3,5,7；圆2: 2,3,6,7；圆3: 4,5,6,7）。拨动 4 位数据看校验灯实时联动；点击「发射宇宙射线」动画流星击中随机 1 位变红，出错校验圆红光报警并显示伴随式 (s4,s2,s1)，玩家直接点中交集受损位一键拆弹修复（`sfx.lockIn()` + `SYNDROME HIT!`）！
   - 活体 BOSS 战（宇宙射线比特风暴 · 高爽感 4 连击拆弹！）：
     * 4 帧深空指令包依次穿越辐射带，每帧有一道可视化宇宙射线划过打翻 1 个比特；
     * 玩家快速看红圆交集与伴随式点击排雷：每精准修好 1 帧，播放音高递增的 `sfx.combo(1..4)`、浮出 `COMBO ×N!` 战果字，同时右侧一块 **4×4 深空探测器神秘像素信号图**实时点亮 1/4 区块；
     * 全程零失误 4 连击通关额外解锁隐藏彩蛋 `zero-error-defuser`（零失误拆弹王）！
3. 完整实现第 5 关（src/levels/ch5-shannon · 香农的游乐场）：
   - 前置 5-1（和香农赌偏心硬币）：拖动正面概率 p (0.01–0.99) 实时画 H(p) 曲线，配一个「实测抛 20 次」有趣迷你按钮感受随机性；下方 4 符号概率分布动态对比等长码（2.00 bit）与真实哈夫曼码平均码长。
   - 前置 5-2（香农极限沙盘）：在二维示波坐标图上分明绘制「可靠通信区（荧光绿）」与「物理禁区（告警红）」，标出 -1.59 dB 功率极限虚线；拖动 B 与 S/N 实时驾驶发光信号工作点巡航。
   - 活体 BOSS 战（深空极限调度 & 手痒作弊按钮）：
     * 按 docs/03 第 5.2 节条件（N0=1, 目标速率 24 kbps, P ≤ 30, B ≤ 25 kHz），合理调配 B 与 P 把工作点送进绿色可靠区破盾！
     * 【全站最炸裂彩蛋】：在控制台旁故意放一个带脉冲微红光的诱人按钮 **`[OVERCLOCK! 强行突破香农墙]`**（或在目标速率强超容量时触发）——玩家一旦手痒按下，Canvas/弹窗立刻上演**定制 SVG 动画：香农骑着独轮车抛着三颗发光小球横穿屏幕、把超频条弹回绿区**，同时触发 `sfx.alarm()` + 香农爆笑吐槽台词 + 解锁隐藏彩蛋 `unicycle-stopper`（逼停独轮车）！
4. 全通关终极仪式（src/components/IronRingModal.tsx + src/engine/badgeCanvas.ts）：
   - 第 5 关通关后触发（首页星图底部也保留「铁戒指荣誉仪式」直达预览入口方便评委体验），展示 Pasupathy《玛莎的孩子们》动人短篇结语。
   - 输入玩家昵称，badgeCanvas.ts 实时渲染 1200×675 高清暗色示波器风格 PNG 荣誉勋章（含精工几何铁戒指徽标、波形光带、5 关点亮态与 S/A/B 评级、已收集的隐藏彩蛋徽章、玩家签名与精选大师金句），提供高清预览与「一键下载 PNG 勋章」。

完成后运行 `npx tsc --noEmit && npx vitest run && npm run build`，确保 T1–T10 全部全绿通过！
```

---

## Prompt 5：Qoder Sites 一键公开部署与发布前自检

```text
请先执行完整发布前自检，确认全站无 TypeScript 错误、T1–T10 全部 Vitest 测试通过、生产静态构建 dist/ 成功且无控制台报错：
1. 运行 `npx tsc --noEmit && npx vitest run && npm run build`。
2. 确认所有资源均为本地内联/打包产物，无外链图片 404，刷新页面无路由 404。
3. 使用 @sites 将 dist/ 发布部署到 Qoder Sites，并将访问策略设置为 Public（公开访问），返回可供大赛评委直接打开体验的公网访问 URL。
```

---

## Prompt 6（可选冲刺加分项）：挂载 Qoder 付费版 Server Function 真大模型实时对话

> 仅在 **前 5 关均已高分通过验收、成功上线 Qoder Sites，且距明天 17:00 仍有富余时间**、同时手头有通义千问（百炼 DashScope）等大模型 API Key 时再执行！

```text
请参照 docs/01-design-spec.md 第四节的 MentorProvider 契约，为当前 Qoder Sites 站点新增后端实时大模型大师对话能力（严格保留 LocalReactiveMentor 作为异常/超额自动降级兜底）：

1. 新增 Qoder Sites Server Function 端点 `/api/mentor-chat`：
   - 仅从服务端环境变量读取 `LLM_API_KEY`、`LLM_BASE_URL`、`LLM_MODEL`（兼容 OpenAI / 阿里云百炼 DashScope 接口），严禁把密钥暴露给前端。
   - 接收 `{ mentorId, question, snapshot, history }`，将 docs/04-humanities-corpus.md 中对应大师的真实性格人设与当前关卡实时参数快照 `snapshot` 注入 System Prompt，使大模型能“看见”玩家此刻调错的频率、调频指数、相位或伴随式并做启发式回应。
   - 做好安全防刷：单次用户提问截断至 300 字、服务端限制 `max_tokens: 350`、单会话携带最近 6 轮历史。
2. 更新 src/mentors/remoteLlmMentor.ts 默认请求 `/api/mentor-chat`；遇到超时（>8s）或 4xx/5xx 报错时自动静默降级至 LocalReactiveMentor，绝不向评委展示报错红框。
3. 在顶栏「AI 导师模式」设置中默认启用「智能双模（优先实时 AI · 断线自动切换本地引擎）」。
4. 运行构建与测试，并告诉我如何在 `/sites` 面板中配置上述环境变量并重新发布。
```

---

## 附录：天池赛题论坛高分作品帖模板（明天 17:00 前发帖）

> **建议标题**：`【StudyHack】《信号纪元 · Light Traffic》—— 复活 5 位通信史传奇大师，把《通信原理》变成能听能玩的示波器打 BOSS 实验室`

```markdown
### 一、作品灵感：先让人玩上头，再让人爱上《通信原理》
上《通信系统原理》时，我和授课老师聊起两个一直想实现的梦想：
1. **复活通信史上的“宝藏导师”**：从写了 14 年幽默专栏 *Light Traffic* 的 MSK 经典论文作者 S. Pasupathy，到写科幻又研究音乐声学的 J. R. Pierce、骑独轮车抛球的香农——能不能靠 AI 把这些幽默风趣的大师“复活”，把学科的乐趣传递给学生？
2. **用真正好玩的打 BOSS 游戏拆解硬核难题**：不是换皮选择题，而是让玩家先在精密示波器里调乐器、扛雷暴、穿激光墙、拆宇宙射线炸弹、甚至忍不住手痒去按“强行突破香农极限”红按钮——在玩爽的过程中，自然悟透通信原理！

于是我们团队使用 **Qoder** 打造了 **《信号纪元 · Light Traffic》**！

### 二、在线直达体验（Qoder Sites 公开免登录）
👉 **在线试玩地址**：`【在此粘贴 Qoder Sites 公开链接】`
> 💡 **评委体验提示**：全站免登录、免配 API Key、点开 5 秒即玩；顶部内置**「自由切关通道」**可直达任意关卡；建议打开电脑声音，直接体验谐波调音、雷暴 AM/FM 对比与连击拆弹音效！

### 三、五大趣味关卡与核心亮点
1. **CH.01 · John R. Pierce（频谱与声音）**：WebAudio 实时调音台拼乐器、抓捕混叠“幽灵波”，发射共振声波炮净化「频谱迷雾怪」。
2. **CH.02 · Edwin Armstrong（噪声与调频）**：引入《魔鬼辞典》噪声哲思，真实听觉对比 AM/FM；BOSS 战每 3.5 秒劈下可视化电磁闪电，切 FM 弹开雷电浮现 `FM IMMUNE!`。
3. **CH.03 ★ · S. Pasupathy（部分响应 & MSK）**：开场玩转 *Light Traffic* `RADAR` 回文翻转彩蛋；眼图保卫战 + 8-bit 发光“比特钢琴”直击 QPSK 180° 急刹车 vs MSK 丝滑连续相位穿越邻道红色激光墙！
4. **CH.04 · Richard Hamming（纠错编码）**：3-bit 码字立方体 + 汉明(7,4) 三圆文氏图校验盘；BOSS 战迎战宇宙射线流星，看红圆交集高速拆弹触发 `COMBO ×4` 升调音效，逐块点亮火星探测器神秘像素图！
5. **CH.05 · Claude Shannon（信息极限）**：和香农赌偏心硬币 + 香农容量二维巡航；界面暗藏诱人闪烁的红色 **`[OVERCLOCK! 强行突破香农墙]`** 按钮——按下去触发**香农骑独轮车抛球横穿拦截**彩蛋！
6. **状态感知大师 + 终极铁戒指仪式**：大师会实时读懂你的波形参数精准吐槽，底层预留 `MentorProvider` 实时大模型无缝扩展接口；通关触发 Pasupathy《玛莎的孩子们》铁戒指宣誓仪式，一键下载刻印你的评级与隐藏彩蛋的高清 PNG 信号勋章！

*(在此粘贴 3 张最惊艳的界面截图/动图：① 第 3 关 Pasupathy MSK 连续相位与红墙；② 第 4 关三圆校验盘拆弹；③ 铁戒指荣誉勋章 PNG)*

### 四、团队信息与 Qoder 开发实践
* **参赛赛道**：StudyHack（学习科研赛道）
* **团队成员**：`【填写你们的团队名与成员分工】`
* **Qoder 实践心得**：我们采用 YC Office Hours 方法先沉淀 `AGENTS.md`、游戏爽感规范与 Vitest DSP 数学校验向量，再用 Qoder 分阶段构建与严格验收，36 小时内完成了全套零外链的实时 DSP 仿真、WebAudio 音效与合成器、定制矢量肖像及 Qoder Sites 公开上线。
```
