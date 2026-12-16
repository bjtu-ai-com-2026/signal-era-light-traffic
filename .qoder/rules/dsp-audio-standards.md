# 通信数学精度与 WebAudio 安全规范（DSP & Audio Standards）

> 本项目面向高校《通信系统原理》师生与专业评委，所有信号处理算法必须源自经典教科书公式，严禁“看起来像波”的伪造数据。

---

## 1. 纯函数解耦与数值安全

1. 所有数学与信号计算必须集中在 `src/engine/dsp.ts`（纯 TypeScript 函数，无 DOM/React 依赖），便于 Vitest 单元测试与多关卡复用。
2. **奇点与数值防爆检查**（必须显式保护）：
   * `sinc(x)`：当 `Math.abs(x) < 1e-8` 时直接返回 `1`。
   * **MSK 功率谱密度** $P_{\text{MSK}}(u) = \frac{16}{\pi^2}\left(\frac{\cos(2\pi u)}{1 - 16u^2}\right)^2$：当 `Math.abs(1 - 16 * u * u) < 1e-6`（即 $u = \pm 0.25$ 可去奇点）时直接返回精确极限 `1.0`！
   * **对数 dB 换算**：$10\log_{10}(\max(x, 10^{-12}))$，并合理限幅（如 `[-60, 10] dB`），禁止返回 `-Infinity` 或 `NaN`。
   * **信息熵** $-p\log_2 p$：当 `p <= 0 || p >= 1` 时该项贡献严格返回 `0`。
3. **Vitest 强制回归测试**：
   * 必须编写 `src/engine/__tests__/dsp.test.ts`，覆盖 `docs/03-dsp-math-spec.md` 中列出的全部标准校验向量（谐波余弦相似度、奈奎斯特混叠频率、卡森带宽、FM 门限与信噪比增益、双二进制部分响应抽样值、MSK 奇点与旁瓣滚降、汉明(7,4) 编码与 1..7 全部单比特错误伴随式定位、香农熵与香农容量）。
   * 每次修改 `dsp.ts` 后必须执行 `npx vitest run` 并保证 100% 通过。

---

## 2. WebAudio 音频工程规范

1. **手势解锁**：仅在用户点击「试听」或音频开关时懒初始化或 `resume()` 唯一的单例 `AudioContext`，绝不在页面加载时偷偷播放声音或抛浏览器 Autoplay 警告。
2. **无爆音包络（Click-Free Envelope）**：
   * 开启音色或噪声时，在 `30ms` 内用 `gain.linearRampToValueAtTime(targetGain, now + 0.03)` 平滑起音；
   * 停止或静音时，在 `40ms` 内平滑降至 `0.0001` 后再断开/停振，彻底杜绝刺耳“咔哒”声。
3. **安全音量上限**：总主增益（Master Gain）硬限制在 `<= 0.28`，避免正弦波叠加或白噪声刺痛评委耳朵。
4. **切关零串音**：每个使用音频的关卡必须在 `useEffect` cleanup 回调中调用 `audioEngine.stopAll()`；顶栏全局静音开关必须立刻生效。
5. **降级容错**：若运行环境无 `AudioContext`（如无头测试浏览器），`audioEngine` 必须静默降级为 no-op，绝不抛出未捕获异常导致页面白屏。
