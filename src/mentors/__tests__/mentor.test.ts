import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocalReactiveMentor } from '../localReactiveMentor';
import { RemoteLLMMentor } from '../remoteLlmMentor';
import { IRON_RING, PERSONAS } from '../personas';
import type { SimulationSnapshot } from '../../types/mentor';

function snapshot(over: Partial<SimulationSnapshot> = {}): SimulationSnapshot {
  return {
    chapterId: 'pierce',
    stage: 'prep1',
    params: {},
    metrics: {},
    bossCleared: false,
    ...over,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('V2 · 状态点评必须是苏格拉底提问', () => {
  it('混叠时只引导观察，不报答案', async () => {
    const mentor = new LocalReactiveMentor();
    const msg = await mentor.reactToState(
      snapshot({ stage: 'prep2', metrics: { isAliasing: true } }),
    );
    expect(msg?.text).toContain('？');
    expect(msg?.text).not.toMatch(/1600|2 倍|两倍/);
  });

  it('汉明点错时引导集合推理，绝不报位号', async () => {
    const mentor = new LocalReactiveMentor();
    const msg = await mentor.reactToState(
      snapshot({ chapterId: 'hamming', stage: 'prep2', metrics: { wrongClicks: 1 } }),
    );
    expect(msg?.text).toContain('？');
    expect(msg?.text).not.toMatch(/第\s*\d\s*位|位号|syndrome\s*\d/i);
  });

  it('Pasupathy 眼图幕优先讲 ISI，且不给「切 1+D」指令', async () => {
    const mentor = new LocalReactiveMentor();
    const msg = await mentor.reactToState(
      snapshot({
        chapterId: 'pasupathy',
        stage: 'prep1',
        params: { mode: 'qpsk', pulse: 'ideal', jitter: 0.25 },
        metrics: { maxAdjacentDb: -20.4 },
      }),
    );
    expect(msg?.text).toContain('拖尾');
    expect(msg?.text).not.toContain('试试切换');
  });

  it('同一状态不重复刷屏，状态切换后可再触发', async () => {
    const mentor = new LocalReactiveMentor();
    const s = snapshot({ stage: 'prep2', metrics: { isAliasing: true } });
    expect(await mentor.reactToState(s)).not.toBeNull();
    expect(await mentor.reactToState(s)).toBeNull();
    await mentor.reactToState(snapshot({ stage: 'prep2', metrics: { isAliasing: false } }));
    expect(await mentor.reactToState(s)).not.toBeNull();
  });

  it('五章通关都有 proud 收尾提问', async () => {
    const mentor = new LocalReactiveMentor();
    for (const id of ['pierce', 'armstrong', 'pasupathy', 'hamming', 'shannon'] as const) {
      const msg = await mentor.reactToState(snapshot({ chapterId: id, bossCleared: true }));
      expect(msg?.mood).toBe('proud');
      expect(msg?.text).toContain('？');
    }
  });
});

describe('V2 · 自由提问诚实化', () => {
  it('快捷追问原文命中预设答案', async () => {
    const mentor = new LocalReactiveMentor();
    const ask = PERSONAS.pierce.quickAsks[0];
    const msg = await mentor.ask('pierce', ask.question, snapshot());
    expect(msg.text).toBe(ask.answer);
  });

  it('专有名词长词优先路由', async () => {
    const mentor = new LocalReactiveMentor();
    const msg = await mentor.ask('hamming', '伴随式为什么等于出错位置？', snapshot({ chapterId: 'hamming' }));
    expect(msg.text).toContain('校验');
  });

  it('单个泛词「噪声」不再误触发无关回答', async () => {
    const mentor = new LocalReactiveMentor();
    const msg = await mentor.ask('armstrong', '噪声', snapshot({ chapterId: 'armstrong' }));
    expect(msg.text).toContain('超出了当前实验的范围');
  });

  it('未命中时诚实说明并给出下一步，不硬凑答案', async () => {
    const mentor = new LocalReactiveMentor();
    const msg = await mentor.ask('shannon', '今天天气怎么样', snapshot({ chapterId: 'shannon' }));
    expect(msg.text).toContain('超出了当前实验的范围');
    expect(msg.text).toContain('实时大模型');
  });

  it('任何回复都不暴露英文代码变量名', async () => {
    const mentor = new LocalReactiveMentor();
    const probes = ['今天天气怎么样', '噪声', '随便聊聊', '为什么'];
    for (const p of probes) {
      const msg = await mentor.ask('pasupathy', p, snapshot({
        chapterId: 'pasupathy',
        metrics: { entropy: 1, maxAdjacentDb: -20.4, capacity: 25.26 },
      }));
      expect(msg.text).not.toMatch(/entropy=|maxAdjacentDb|capacity=|仪表盘/);
    }
  });
});

describe('V2 · 史实勘误与语料完整性', () => {
  it('Armstrong 明确区分 1918 超外差与 1933 宽带 FM', () => {
    expect(PERSONAS.armstrong.beyond.life).toContain('1918');
    expect(PERSONAS.armstrong.beyond.life).toContain('1933');
  });

  it('铁戒指文案区分吉卜林诗与 Pasupathy 专栏', () => {
    const all = IRON_RING.paragraphs.join('');
    expect(all).toContain('The Sons of Martha');
    expect(all).toContain('The Children of Martha');
    expect(all).toContain('1993');
    expect(IRON_RING.source).toContain('Kipling');
  });

  it('每条金句都标明可溯源或编者提炼', () => {
    for (const persona of Object.values(PERSONAS)) {
      expect(['sourced', 'editorial']).toContain(persona.beyond.quoteKind);
      expect(persona.beyond.quoteSource.length).toBeGreaterThan(4);
      expect(persona.opening.length).toBeGreaterThan(40);
      expect(persona.quickAsks.length).toBeGreaterThanOrEqual(3);
    }
    expect(PERSONAS.pasupathy.beyond.quoteKind).toBe('sourced');
    expect(PERSONAS.armstrong.beyond.quoteKind).toBe('editorial');
  });
});

describe('RemoteLLMMentor · 8 秒超时无感降级', () => {
  const config = { endpoint: 'https://example.invalid/v1', apiKey: 'sk-test', model: 'qwen-plus' };

  it('网络异常时静默回落本地引擎', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new Error('network down')));
    const mentor = new RemoteLLMMentor(config);
    const msg = await mentor.ask('pierce', '晶体管的名字真是您起的吗？', snapshot(), []);
    expect(msg.text).toBe(PERSONAS.pierce.quickAsks[0].answer);
  });

  it('HTTP 500 时静默回落', async () => {
    vi.stubGlobal('fetch', () => Promise.resolve({ ok: false, status: 500 } as Response));
    const mentor = new RemoteLLMMentor(config);
    const msg = await mentor.ask('pierce', '随便聊聊', snapshot(), []);
    expect(msg.text).toContain('超出了当前实验的范围');
  });

  it('OpenAI 兼容响应被正确解析', async () => {
    vi.stubGlobal('fetch', () =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ choices: [{ message: { content: '你好，年轻工程师。' } }] }),
      } as unknown as Response),
    );
    const mentor = new RemoteLLMMentor(config);
    const msg = await mentor.ask('pierce', '你好', snapshot(), []);
    expect(msg.text).toBe('你好，年轻工程师。');
  });

  it('状态点拨始终走本地引擎，零网络等待', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const mentor = new RemoteLLMMentor(config);
    const msg = await mentor.reactToState(snapshot({ metrics: { isAliasing: true } }));
    expect(msg).not.toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});