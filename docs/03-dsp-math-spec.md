# 五大关卡通信数学模型与标准测试向量（03-dsp-math-spec）

> **强制要求**：本文件中的所有公式必须以纯函数形式实现在 `src/engine/dsp.ts`，且所有标准测试向量必须写入 `src/engine/__tests__/dsp.test.ts` 并通过 `npx vitest run`。

---

## 第 1 关 · John R. Pierce（谐波合成 & 奈奎斯特采样）

### 1.1 傅里叶谐波合成与音色相似度
* 基频 $f_0 = 440\text{ Hz}$，5 次谐波振幅向量 $\mathbf{A} = [A_1, A_2, A_3, A_4, A_5]$（每个分量范围 `[0, 1]`）：
  $$x(t) = \sum_{k=1}^{5} A_k \sin(2\pi k f_0 t)$$
* **目标乐器模板**：
  * 小关 1-1 目标（类单簧管奇次谐波音色）：$\mathbf{A}_{\text{target}} = [1.00, 0.15, 0.70, 0.10, 0.45]$
  * BOSS 战纯净原音目标（暖弦乐音色）：$\mathbf{A}_{\text{boss}} = [1.00, 0.65, 0.40, 0.25, 0.15]$
* **音色余弦相似度**（范围 `[0, 1]`）：
  $$\text{sim}(\mathbf{A}, \mathbf{B}) = \frac{\sum_{k=1}^{5} A_k B_k}{\sqrt{\sum A_k^2}\sqrt{\sum B_k^2}}$$
  （当任意向量全为 0 时返回 `0`，避免 `0/0`）。
* **过关条件**：
  * 小关 1-1：$\text{sim} \ge 0.92$（且基波 $A_1 \ge 0.4$ 防止微弱静音蒙混过关）。

### 1.2 奈奎斯特采样与混叠计算
* 设测试信号最高频率 $f_{\max} = 800\text{ Hz}$，采样率滑块范围 $f_s \in [400, 3200]\text{ Hz}$（步进 `20 Hz`）。
* **混叠频率公式**（折叠回基带 $[0, f_s/2]$）：
  $$f_{\text{alias}}(f, f_s) = \left| f - \text{round}\!\left(\frac{f}{f_s}\right) \cdot f_s \right|$$
* **判定**：
  * `isAliasing = fs < 2 * fMax`（即 `fs < 1600`）
  * 工程安全锁定（留出滤波器过渡保护带）：`isCleanLocked = fs >= 1700`（小关 1-2 过关条件）。
* **BOSS 战（频谱迷雾怪）**：
  * 场景：有用信号占频段 $f \in [440, 1320]\text{ Hz}$（含 $f_0=440$ 的 1–3 次谐波），敌人注入 $2200\text{ Hz}$ 高频噪声干扰，系统有最大可用采样率提示与低通滤波器截止频率 $f_c \in [500, 2800]\text{ Hz}$。
  * 破盾三条件：① 采样率 $f_s \ge 2800\text{ Hz}$（避免 Useful 信号混叠，且在预算 $\le 3600\text{ Hz}$ 内）；② 低通截止频率 $f_c \in [1400, 1950]\text{ Hz}$（放行 3 次谐波、滤除 2200 Hz 寄生噪声）；③ 谐波补偿相似度 $\ge 0.90$。

---

## 第 2 关 · Edwin H. Armstrong（AM/FM 抗噪与门限效应）

### 2.1 数学模型（标准广播 FM 标度）
* 调制音频最高带宽 $f_m = 15\text{ kHz}$。
* 基带归一化输入信噪比：$\gamma_{\text{dB}} = \gamma_{\text{storm}} + P_{\text{boost}}$（单位 dB），线性值 $\gamma = 10^{\gamma_{\text{dB}}/10}$。
* **AM 模式（100% 单音调幅，$m = 1$）**：
  * 传输带宽：$B_{\text{AM}} = 2 f_m = 30\text{ kHz}$
  * 输出信噪比：$\text{SNR}_{o,\text{AM}} = \frac{1}{3} \gamma \implies \text{SNR}_{o,\text{AM}}(\text{dB}) = \gamma_{\text{dB}} - 4.771\text{ dB}$
* **FM 模式（调频指数 $\beta \in [0.5, 8.0]$）**：
  * **卡森带宽**：$B_{\text{FM}} = 2(\beta + 1) f_m$（单位 kHz）
  * **解调器输入信噪比（射频带内）**：
    $$\text{SNR}_{i,\text{dB}} = \gamma_{\text{dB}} - 10\log_{10}\!\big(2(\beta + 1)\big)$$
  * **理想门限以上输出信噪比**（$\text{SNR}_{i,\text{dB}} \ge 10\text{ dB}$）：
    $$\text{SNR}_{o,\text{FM,ideal}}(\text{dB}) = \gamma_{\text{dB}} + 10\log_{10}(1.5\,\beta^2)$$
  * **FM 门限效应崩溃模型**（$\text{SNR}_{i,\text{dB}} < 10\text{ dB}$）：
    $$\text{penalty}_{\text{dB}} = 4.5 \cdot (10 - \text{SNR}_{i,\text{dB}})^{1.35}$$
    $$\text{SNR}_{o,\text{FM}}(\text{dB}) = \max\!\big(-10,\; \text{SNR}_{o,\text{FM,ideal}}(\text{dB}) - \text{penalty}_{\text{dB}}\big)$$
    `isBelowThreshold = snrInDb < 10`。

### 2.2 关卡过关与 BOSS 指标
* 小关 2-1（AM 遇噪）：拖动雷暴噪声观察 AM 信噪比跌破 `12 dB` 并点击试听感受噪声，点击确认理解进入下一关。
* 小关 2-2（FM 体验）：在 $\gamma_{\text{dB}} = 22\text{ dB}$ 下，通过调大 $\beta$ 使输出 SNR 超过 `35 dB` 且不触发门限崩溃（例如 $\beta \in [4.0, 6.0]$）。
* **BOSS 战（雷暴干扰源）**：
  * 固定条件：雷暴基线 $\gamma_{\text{storm}} = 15\text{ dB}$，发射功率增益滑块 $P_{\text{boost}} \in [0, 10]\text{ dB}$（**功耗预算上限 $\le 7\text{ dB}$**），总带宽预算 **$B_{\max} = 200\text{ kHz}$**。
  * 破盾四条件：① 模式选 `FM`；② 功耗 $P_{\text{boost}} \le 7\text{ dB}$；③ 卡森带宽 $B_{\text{FM}} \le 200\text{ kHz}$（即 $\beta \le 5.66$）；④ 守在门限之上（$\text{SNR}_i \ge 10\text{ dB}$）且输出 **$\text{SNR}_o \ge 34\text{ dB}$**！（典型最优解：$P_{\text{boost}} = 7\text{ dB} \Rightarrow \gamma = 22\text{ dB}$，$\beta = 4.5 \Rightarrow B = 165\text{ kHz}, \text{SNR}_i = 11.59\text{ dB}, \text{SNR}_o = 36.83\text{ dB}$）。

---

## 第 3 关 · Subbarayan Pasupathy（部分响应 & MSK 连续相位）★

### 3.1 小关 3-1：升余弦滚降 vs 第 I 类部分响应（1975 论文）
* 归一化 $\text{sinc}(x) = \begin{cases} 1 & |x| < 10^{-8} \\ \frac{\sin(\pi x)}{\pi x} & \text{otherwise} \end{cases}$
* **升余弦脉冲（滚降系数 $\alpha \in [0, 1]$）**：
  $$h_{\text{RC}}(t) = \text{sinc}(t/T) \cdot \frac{\cos(\pi \alpha t / T)}{1 - (2\alpha t / T)^2}$$
  （奇点保护：当 $|1 - (2\alpha t / T)^2| < 10^{-6}$ 时返回精确极限 $\frac{\pi}{4}\,\text{sinc}\!\left(\frac{1}{2\alpha}\right)$！）
  所需带宽：$B_{\text{RC}} = \frac{1 + \alpha}{2T}$。
* **第 I 类部分响应 / 双二进制编码 $H(D) = 1 + D$**：
  $$h_{\text{PR}}(t) = \text{sinc}(t/T) + \text{sinc}\!\left(\frac{t - T}{T}\right)$$
  * 严格在 $t = 0$ 与 $t = T$ 处为 `1`，在所有其他整数倍 $t = kT$ 处为 `0`；
  * 拖尾按 $t^{-2}$ 迅速衰减（对比理想低通的 $t^{-1}$），**且所需带宽严格压在极限奈奎斯特带宽 $\frac{1}{2T}$！**
  * 双极性输入 $a_k \in \{-1, +1\}$ 经 $y_k = a_k + a_{k-1}$ 形成清晰的 **3 电平眼图（$-2, 0, +2$）**。

### 3.2 小关 3-2：QPSK vs MSK 连续相位树与精确 PSD（1979 论文）
* 给定比特序列 $b_k \in \{0, 1\}$，映射极性 $a_k = 2b_k - 1 \in \{-1, +1\}$：
  * **MSK 相位轨迹**（调制指数 $h = 0.5$，在区间 $[kT_b, (k+1)T_b]$ 内）：
    $$\phi_{\text{MSK}}(t) = \phi_k + \pi h a_k \frac{t - k T_b}{T_b}, \quad \phi_{k+1} = \phi_k + \pi h a_k$$
    每比特周期内相位连续线性变化 $\pm \frac{\pi}{2}$，**绝无相位跳变**！
  * **QPSK 相位轨迹**：每 2 比特一个符号，符号跳变边界产生 $\pm \frac{\pi}{2}$ 或 **$\pm \pi$（$180^\circ$ 剧烈突变）**。
* **归一化基带功率谱密度**（设归一化频率 $u = f T_b \in [0, 3.0]$）：
  * **QPSK**：
    $$P_{\text{QPSK}}(u) = 2\,\text{sinc}^2(2u), \quad \text{峰值 } P_{\text{QPSK}}(0) = 2.0$$
  * **MSK（$h = 0.5$）**：
    $$P_{\text{MSK}}(u) = \begin{cases} 1.0 & |1 - 16u^2| < 10^{-6} \;\;(u = \pm 0.25\text{ 可去奇点}) \\ \dfrac{16}{\pi^2}\left(\dfrac{\cos(2\pi u)}{1 - 16u^2}\right)^2 & \text{otherwise} \end{cases}, \quad \text{峰值 } P_{\text{MSK}}(0) = \frac{16}{\pi^2} \approx 1.6211$$
  * **相对峰值分贝（画图与邻道对比用）**：
    $$P_{\text{dB}}(u) = \max\!\left(-60,\; 10\log_{10}\!\left(\frac{P(u)}{P(0)}\right)\right)$$
  * **可调指数 CPFSK（用于 BOSS 战滑块探索 $h \in [0.25, 1.0]$）**：
    * 当 $h = 0.5$ 时采用精确 $P_{\text{MSK}}(u)$；
    * 当 $h \neq 0.5$ 时，展示两效应：① 若 $h < 0.5$，标记 `isOrthogonal = false`（无法最小正交解调）；② 随 $h$ 增大，主瓣外扩（主瓣宽度按 $(1 + h)$ 比例右移并压进邻道区），用平滑数值近似或基于调制载波 FFT 计算实时谱，确保 $h \in [0.48, 0.52]$ 是唯一同时满足“正交 + 邻道泄漏 $\le -25\text{ dB}$”的甜蜜区！

### 3.3 BOSS 战（邻道挤兑墙）
* 邻道红区定义为归一化频偏 $u \ge 1.35$。
* 计算该红区内的最大相对功率泄漏 `maxAdjacentDb`：
  * QPSK 在红区峰值约 `-17.9 dB`（撞墙红灯！）；
  * MSK（$h = 0.5$）在 $u \ge 1.35$ 的峰值约 **`-29.8 dB`**（轻松压在 `-25 dB` 红线以下！）。
* **破盾三条件**：① 选择连续相位模式（恒包络无 $180^\circ$ 跳变）；② 满足最小正交条件 $h \ge 0.5$；③ 邻道带外泄漏 `maxAdjacentDb <= -25 dB`。

---

## 第 4 关 · Richard Hamming（汉明距离 & 汉明(7,4) 校验）

### 4.1 汉明距离
* 两个等长二进制串 `a`, `b` 的汉明距离 `hammingDistance(a, b)` = 对应位不相等的个数。
* 纠错能力：$t = \lfloor (d_{\min} - 1) / 2 \rfloor$；检错能力：$e = d_{\min} - 1$。

### 4.2 汉明(7,4) 系统码（1-based 索引便于直接映射三圆文氏图）
* 码字 7 位排列（数组下标 `0..6` 对应 1-based 位号 `1..7`）：
  `[p1, p2, d1, p4, d2, d3, d4]`
* **编码函数** `encodeHamming74(data: [0|1, 0|1, 0|1, 0|1])`:
  * `p1 = d1 ^ d2 ^ d4`（圆 1：位 1, 3, 5, 7）
  * `p2 = d1 ^ d3 ^ d4`（圆 2：位 2, 3, 6, 7）
  * `p4 = d2 ^ d3 ^ d4`（圆 3：位 4, 5, 6, 7）
* **伴随式译码函数** `decodeHamming74(received: number[])`:
  * `s1 = r[0] ^ r[2] ^ r[4] ^ r[6]`
  * `s2 = r[1] ^ r[2] ^ r[5] ^ r[6]`
  * `s4 = r[3] ^ r[4] ^ r[5] ^ r[6]`
  * `errorPos1Based = s4 * 4 + s2 * 2 + s1`（`0` 表示无错，`1..7` 精确指向出错位号！）
  * 自动纠错后的码字与提取出的 4 位数据 `[c[2], c[4], c[5], c[6]]`。

---

## 第 5 关 · Claude Shannon（信息熵、哈夫曼与香农极限）

### 5.1 信息熵与哈夫曼平均码长
* 二元熵：$H_2(p) = -p\log_2 p - (1-p)\log_2(1-p)$（$p \le 0$ 或 $p \ge 1$ 返回 `0`）。
* 一般离散信源熵：$H(\mathbf{p}) = -\sum_{p_i > 0} p_i \log_2 p_i$。
* 4 符号真实哈夫曼编码长度计算器 `huffmanAvgLength(probs: number[])`：用标准最小堆/排序合并构建哈夫曼树，返回各符号码字及加权平均码长 $L = \sum p_i l_i$，验证始终满足 $H(\mathbf{p}) \le L < H(\mathbf{p}) + 1$。

### 5.2 香农-哈特利信道容量与极限红线
* 信道容量：$C(B, \text{SNR}) = B \log_2(1 + \text{SNR})$
* 固定噪声谱密度 $N_0$ 与总发射功率 $P$ 时：$\text{SNR} = \frac{P}{N_0 B}$，则
  $$C(B, P, N_0) = B \log_2\!\left(1 + \frac{P}{N_0 B}\right)$$
  当 $B \to \infty$ 时，渐近极限 $C_\infty = \frac{P}{N_0 \ln 2}$，对应每比特信噪比下限 $\frac{E_b}{N_0} \ge \ln 2 \approx -1.5917\text{ dB}$。
* **BOSS 战（深空极限调度）**：
  * 固定条件：深空噪声谱密度 $N_0 = 1.0$（归一化单位），目标回传速率 $R_{\text{target}} = 24.0\text{ kbps}$，功耗预算上限 $P \le 30.0$，带宽上限 $B \le 25.0\text{ kHz}$。
  * 检查典型可达点：$P = 28, B = 20 \Rightarrow \text{SNR} = 1.4 \Rightarrow C = 20 \log_2(2.4) \approx 25.26\text{ kbps} \ge 24.0\text{ kbps}$！（过关！）
  * 检查超限彩蛋触发：玩家若开启“强制提速”或把目标设定速率拉至 $R > C$，立刻判定 `exceedsShannonLimit = true`，触发**「香农骑独轮车抛球拦截」彩蛋**！

---

## 标准 Vitest 验收测试向量（必须全部写入 `src/engine/__tests__/dsp.test.ts`）

| 序号 | 测试项 | 输入 | 期望精确结果 / 断言 |
| :--- | :--- | :--- | :--- |
| T1 | 谐波余弦相似度 | `[1,0.5,0,0,0]` vs 自身；与 `[0,0,1,0,0]` | 分别接近 `1.0` 和 `0.0`；全零输入不返回 `NaN` |
| T2 | 混叠频率计算 | `f = 800, fs = 1000`；`f = 800, fs = 1800` | 前者 `200 Hz` 且 `isAliasing = true`；后者 `800 Hz` 且 `isAliasing = false` |
| T3 | 卡森带宽与 FM 增益 | `fm = 15, beta = 5, gammaDb = 22` | `B_FM = 180`；`snrInDb ≈ 11.21`（≥10）；`snrOutDb ≈ 37.74`（比 AM `17.23` 高 `+20.5 dB`） |
| T4 | FM 门限效应崩溃 | `fm = 15, beta = 8, gammaDb = 22` | `snrInDb ≈ 9.45 < 10`；`isBelowThreshold = true`；输出 SNR 显著低于理想公式值 |
| T5 | 部分响应 $1+D$ 抽样点 | `t/T = 0, 1, 2, -1` | `h(0) ≈ 1`, `h(1) ≈ 1`, `h(2) ≈ 0`, `h(-1) ≈ 0` |
| T6 | **MSK 奇点防护** | `u = 0`, `u = 0.25`, `u = -0.25` | `P(0) ≈ 1.6211`；`P(±0.25) === 1.0`（严禁 `NaN` / `Infinity`） |
| T7 | **MSK vs QPSK 邻道压制** | `u = 1.5`（对比归一化 dB） | QPSK 旁瓣衰减显著慢于 MSK；MSK 在 `u >= 1.35` 最大泄漏 `<= -25 dB` |
| T8 | **汉明(7,4) 全 7 位单错纠错** | `data = [1, 0, 1, 1]` | 编码得 `[0, 1, 1, 0, 0, 1, 1]`；分别翻转位 `1..7` 后 `decodeHamming74` 全部精确返回对应 `errorPos1Based` 并无损还原 `[1, 0, 1, 1]` |
| T9 | 香农熵边界与峰值 | `p = 0`, `p = 0.5`, `p = 1` | `H(0) = 0`, `H(0.5) = 1.0`, `H(1) = 0`（无 `NaN`） |
| T10 | 香农容量与极限 | `B = 10, SNR = 15`；`B = 1e6, P = 1, N0 = 1` | 前者 `C === 40.0`；后者渐近趋于 `1 / ln(2) ≈ 1.4427` |
