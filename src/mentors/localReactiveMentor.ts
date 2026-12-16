import type {
  MentorId,
  MentorMessage,
  MentorMood,
  MentorProvider,
  SimulationSnapshot,
} from '../types/mentor';
import { PERSONAS } from './personas';

let seq = 0;
export function makeMessage(
  text: string,
  mood: MentorMood,
  role: 'mentor' | 'user' = 'mentor',
): MentorMessage {
  seq += 1;
  return { id: `m${Date.now().toString(36)}-${seq}`, role, text, mood, timestamp: Date.now() };
}

function num(s: SimulationSnapshot, key: string, fallback = 0): number {
  const v = s.metrics[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function flag(s: SimulationSnapshot, key: string): boolean {
  return s.metrics[key] === true;
}

function param(s: SimulationSnapshot, key: string): string {
  const v = s.params[key];
  return typeof v === 'string' ? v : '';
}

function paramNum(s: SimulationSnapshot, key: string, fallback = 0): number {
  const v = s.params[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

interface ReactionRule {
  id: string;
  mood: MentorMood;
  test: (s: SimulationSnapshot) => boolean;
  text: string;
}

/** 全部状态点评都是苏格拉底式提问：只引导观察与推理，绝不报出答案数值或操作步骤。 */
const RULES: Record<MentorId, ReactionRule[]> = {
  pierce: [
    {
      id: 'cleared',
      mood: 'proud',
      test: (s) => s.bossCleared,
      text: '你把一团混杂的迷雾还原成了乐声。回头想想：这一路上你真正依赖的是哪两条判据？',
    },
    {
      id: 'aliasing',
      mood: 'curious',
      test: (s) => flag(s, 'isAliasing'),
      text: '重建波里多出了一条原本不存在的慢波。你觉得它是从哪儿冒出来的——采样点之间漏掉了什么？',
    },
    {
      id: 'filter-too-tight',
      mood: 'curious',
      test: (s) => s.stage === 'boss' && flag(s, 'filterCutsHarmonics'),
      text: '尖啸是安静了，可音乐也一起变闷了。听一听：被削掉的究竟是噪声，还是乐器本身的成分？',
    },
    {
      id: 'timbre-close',
      mood: 'proud',
      test: (s) => num(s, 'similarity') >= 0.92,
      text: '两条波形几乎贴在一起了。现在闭上眼再听一次——你能说出耳朵刚才是靠什么分辨它们的吗？',
    },
    {
      id: 'timbre-low',
      mood: 'curious',
      test: (s) => s.stage === 'prep1' && num(s, 'similarity') < 0.65,
      text: '音色还差一点灵魂。把注意力放在波形的凹凸对称性上：哪几根推子改变形状最明显？',
    },
  ],

  armstrong: [
    {
      id: 'cleared',
      mood: 'proud',
      test: (s) => s.bossCleared,
      text: '风暴里的广播清澈了。你能用一句话说出，你刚才是拿什么换来了这份清晰吗？',
    },
    {
      id: 'below-threshold',
      mood: 'curious',
      test: (s) => flag(s, 'isBelowThreshold'),
      text: '输出突然塌了下去。看一眼输入信噪比那条虚线：它和门限红线的相对位置发生了什么变化？',
    },
    {
      id: 'limiter-am',
      mood: 'curious',
      test: (s) => s.stage === 'prep1' && flag(s, 'limiterOn') && param(s, 'mode') === 'am',
      text: '毛刺被削平了，可音乐也一起没了。想一想：AM 把信息藏在了波形的哪个部位？',
    },
    {
      id: 'limiter-fm',
      mood: 'proud',
      test: (s) => s.stage === 'prep1' && flag(s, 'limiterOn') && param(s, 'mode') === 'fm',
      text: '削平幅度之后音乐反而更干净了。这说明 FM 的信息并没有写在幅度上——那它写在哪儿？',
    },
    {
      id: 'over-budget',
      mood: 'curious',
      test: (s) => flag(s, 'overBandwidthBudget') || flag(s, 'overPowerBudget'),
      text: '预算红线被越过去了。频带宽度和调频指数之间是什么关系？往哪个方向拧能同时省带宽又保清晰？',
    },
  ],

  pasupathy: [
    {
      id: 'cleared',
      mood: 'proud',
      test: (s) => s.bossCleared,
      text: '旁瓣沉下去了，相位也连成了一条丝滑的线。你觉得「最小」这两个字，究竟最小化的是什么？',
    },
    {
      id: 'non-orthogonal',
      mood: 'curious',
      test: (s) => s.stage === 'boss' && !flag(s, 'isOrthogonal'),
      text: '接收机现在分不清两个频率了。看看相关系数那条曲线：它什么时候才真正穿过零？',
    },
    {
      id: 'phase-crash',
      mood: 'curious',
      test: (s) =>
        s.stage !== 'prep1' && param(s, 'mode') === 'qpsk' && num(s, 'maxAdjacentDb', -60) > -25,
      text: '能量飞溅到隔壁车道去了。盯着相位轨迹的拐角：那一瞬间波形发生了什么，频谱才会这样喷溅？',
    },
    {
      id: 'eye-closed',
      mood: 'curious',
      test: (s) =>
        s.stage === 'prep1' && paramNum(s, 'jitter') > 0.12 && param(s, 'pulse') === 'ideal',
      text: '眼睛几乎糊死了。看看冲激响应的拖尾：它衰减得够快吗？相邻码元为什么会互相污染？',
    },
    {
      id: 'partial-response',
      mood: 'proud',
      test: (s) => s.stage === 'prep1' && param(s, 'pulse') === 'duobinary',
      text: '眼睛睁开了，带宽却没变宽。既然串扰还在，为什么反而能判决了？这里的取舍是什么？',
    },
  ],

  hamming: [
    {
      id: 'cleared',
      mood: 'proud',
      test: (s) => s.bossCleared,
      text: '探测器图像回来了。现在我想问你一个更大的问题：你所在领域里真正重要的问题是什么？',
    },
    {
      id: 'two-bit-boundary',
      mood: 'curious',
      test: (s) => flag(s, 'twoBitDemo'),
      text: '译码器这次非常自信地改了一个位置，可结果反而更糟了。它凭什么这么自信？它的假设是什么？',
    },
    {
      id: 'wrong-click',
      mood: 'curious',
      test: (s) => num(s, 'wrongClicks') > 0,
      text: '这个位置不太对。把它分别放进三个圆里数一数：它落在红圆里，还是落在某个正常的绿圆里？',
    },
    {
      id: 'ambiguous',
      mood: 'curious',
      test: (s) => s.stage === 'prep1' && flag(s, 'ambiguous'),
      text: '三个合法码字都是一步之遥。如果你是接收机，你凭什么替发信人做决定？',
    },
    {
      id: 'unique',
      mood: 'proud',
      test: (s) => s.stage === 'prep1' && flag(s, 'uniqueNearest'),
      text: '这次只有一个码字离得最近。想一想：合法码字之间的「距离」和你能纠几个错，是什么关系？',
    },
    {
      id: 'defused',
      mood: 'proud',
      test: (s) => num(s, 'repaired') > 0 && num(s, 'wrongClicks') === 0,
      text: '正中靶心。你是怎么用红圆和绿圆的组合，把唯一一个可疑位置夹出来的？',
    },
  ],

  shannon: [
    {
      id: 'cleared',
      mood: 'proud',
      test: (s) => s.bossCleared,
      text: '数据安全抵达了。回头看这条容量曲线：真正拦住你的那堵墙，是由哪两个量共同砌成的？',
    },
    {
      id: 'unicycle',
      mood: 'humorous',
      test: (s) => flag(s, 'exceedsShannonLimit'),
      text: '嘀嘀——独轮车紧急刹车！你觉得这堵墙是工程还没做到位，还是它本来就写在了物理里？',
    },
    {
      id: 'biased-coin',
      mood: 'curious',
      test: (s) =>
        s.stage === 'prep1' && (paramNum(s, 'p', 0.5) < 0.1 || paramNum(s, 'p', 0.5) > 0.9),
      text: '这枚硬币的结果你几乎能提前猜到。那么告诉你结果时，你还会有多少「惊讶」？',
    },
    {
      id: 'bandwidth-saturation',
      mood: 'curious',
      test: (s) => s.stage !== 'prep1' && flag(s, 'nearPowerLimit'),
      text: '带宽一直在加，曲线却越来越平。除了信号，接收机还会随带宽一起收进来什么东西？',
    },
  ],
};

interface KnowledgeEntry {
  mentor: MentorId;
  /** 只使用专有名词长词，避免单个泛词误触发。 */
  terms: string[];
  answer: string;
}

const KNOWLEDGE: KnowledgeEntry[] = [
  {
    mentor: 'pierce',
    terms: ['傅里叶', '谐波', '泛音', '音色', 'fourier'],
    answer:
      '任何周期信号都能拆成一串正弦谐波。耳朵听到的「音色」，就是这串谐波振幅配比的形状——这也是波形凹凸不同的原因。',
  },
  {
    mentor: 'pierce',
    terms: ['奈奎斯特', '采样定理', '混叠', 'aliasing', '采样率', '重建'],
    answer:
      '采样太稀时，高频会折叠成一个原本不存在的低频「幽灵」。要无失真还原，采样频率必须高于信号最高频率的两倍，工程上还要留滤波器过渡带的余量。',
  },
  {
    mentor: 'pierce',
    terms: ['晶体管', 'transistor', '科幻小说'],
    answer:
      '1948 年贝尔实验室为新器件命名时，我把 resistor 与 transfer 的意味合成了 Transistor。写科幻练出来的文字感，总算派上了用场。',
  },
  {
    mentor: 'armstrong',
    terms: ['卡森', 'carson', '带宽公式'],
    answer: '卡森公式 B ≈ 2(β+1)f_m 把绝大部分功率圈进带宽里。β 越大抗噪越强，频带账单也越贵。',
  },
  {
    mentor: 'armstrong',
    terms: ['限幅器', 'limiter', '削平'],
    answer:
      '限幅器把幅度毛刺一刀削平。AM 的信息就写在幅度里，所以连信息一起削掉；FM 的信息写在频率变化里、幅度本就恒定，削完反而更干净。',
  },
  {
    mentor: 'armstrong',
    terms: ['门限效应', '门限悬崖', 'threshold', 'click noise'],
    answer:
      '调频增益建立在载波压制噪声的前提上。带内噪声一旦淹没载波，解调器会产生大量随机相位跳变脉冲，输出信噪比像跳崖一样暴跌。',
  },
  {
    mentor: 'armstrong',
    terms: ['超外差', 'superheterodyne', '魔鬼辞典'],
    answer:
      '超外差是我 1918 年的工作，宽带调频关键专利则是 1933 年。至于《魔鬼辞典》那句「噪声是未经驯化的音乐」，出自作家 Ambrose Bierce——同一个信号对你是音乐、对邻居可能就是噪声。',
  },
  {
    mentor: 'pasupathy',
    terms: ['部分响应', '双二进制', '相关编码', 'duobinary'],
    answer:
      '第 I 类部分响应 H(D)=1+D 主动引入一次已知的相邻码元叠加，换来拖尾按 1/t² 快速收敛，带宽仍压在 1/(2T) 的奈奎斯特极限上。',
  },
  {
    mentor: 'pasupathy',
    terms: ['眼图', '码间串扰', 'isi', '定时抖动'],
    answer:
      '眼图是把许多码元周期叠在一起看。眼睛睁得越大判决余量越足；定时抖动与慢衰减拖尾会让眼皮慢慢合上。',
  },
  {
    mentor: 'pasupathy',
    terms: ['msk', '最小频移', '连续相位', '旁瓣', '调制指数'],
    answer:
      '相干 CPFSK 的相关系数是 ρ(h)=sinc(2h)，第一个零点在 h=0.5——这就是 MSK 里「最小」的含义。它消除了相位跳变，旁瓣按 f⁻⁴ 沉降，比 QPSK 的 f⁻² 快得多。',
  },
  {
    mentor: 'pasupathy',
    terms: ['回文', 'palindrome', 'light traffic', '玛莎的孩子们'],
    answer:
      '我在 IEEE Communications Magazine 写了 14 年 Light Traffic 专栏。回文、莎士比亚和工程伦理都能聊——公式背后是活生生的人。',
  },
  {
    mentor: 'hamming',
    terms: ['汉明距离', '码距', 'dmin', '纠错能力'],
    answer: '最小码距 d 决定能力：能纠 ⌊(d-1)/2⌋ 个错、能检 d-1 个错。汉明(7,4) 的 d=3，所以恰好纠一位。',
  },
  {
    mentor: 'hamming',
    terms: ['伴随式', 'syndrome', '校验圆', '奇偶校验', '文氏图'],
    answer:
      '三个校验圆各是一次数「1」的奇偶统计。把三个圆的奇偶结果拼成二进制，就得到伴随式——它恰好等于出错位置的门牌号，因为校验位被故意放在 1、2、4 号位。',
  },
  {
    mentor: 'hamming',
    terms: ['汉明码', 'hamming(7,4)', '冗余', '两位错', '2 位错'],
    answer:
      '汉明(7,4) 用 3 个校验位保护 4 个数据位。它只能纠 1 位错；同时错 2 位时，译码器仍会「自信地」改一个位置，反而把对的改错——这是必考的边界。',
  },
  {
    mentor: 'hamming',
    terms: ['你和你的研究', 'you and your research', '重要的问题'],
    answer:
      '第一要有勇气挑真正重要的问题，而不是只做安全琐碎的小修补；第二要学会学习、持续思考。伟大的工作从来不是撞大运。',
  },
  {
    mentor: 'shannon',
    terms: ['信息熵', '惊讶度', '不确定性强', 'entropy'],
    answer: '熵是平均意外程度 H = -Σ p log₂ p。越猜不到的结果携带的信息越多；完全确定的事件信息量为零。',
  },
  {
    mentor: 'shannon',
    terms: ['哈夫曼', 'huffman', '平均码长', '压缩'],
    answer:
      '哈夫曼编码给概率大的符号配短码、概率小的配长码，平均码长 L 满足 H ≤ L < H+1。它是熵这个下限最朴素的一次逼近。',
  },
  {
    mentor: 'shannon',
    terms: ['信道容量', '香农极限', '香农公式', '无限带宽', '-1.59'],
    answer:
      'C = B log₂(1+S/N)。带宽变宽时接收机放进来的噪声 N₀B 也同步变大，两者一抵消，容量收敛到 P/(N₀ln2)，对应每比特信噪比下限约 -1.59 dB。',
  },
  {
    mentor: 'shannon',
    terms: ['独轮车', '机械鼠', '杂耍', 'theseus'],
    answer:
      '不要过早用「有没有实用价值」去限制好奇心。那些看似为了好玩折腾的小发明，恰恰是大脑最自由、最有创造力的时候。',
  },
];

const OUT_OF_SCOPE =
  '这个问题超出了当前实验的范围，你可以试试下面几个本关核心问题，或在设置里接入实时大模型自由深聊。';

function normalize(text: string): string {
  return text.toLowerCase().replace(/[\s，。？！、,.?!「」『』“”"'（）()]/g, '');
}

export class LocalReactiveMentor implements MentorProvider {
  readonly mode = 'local' as const;

  private lastRule = new Map<MentorId, string>();

  async reactToState(snapshot: SimulationSnapshot): Promise<MentorMessage | null> {
    const rules = RULES[snapshot.chapterId];
    const hit = rules.find((r) => r.test(snapshot));
    const key = hit ? hit.id : 'none';
    if (this.lastRule.get(snapshot.chapterId) === key) return null;
    this.lastRule.set(snapshot.chapterId, key);
    if (!hit) return null;
    return makeMessage(hit.text, hit.mood);
  }

  resetReactions(chapterId?: MentorId): void {
    if (chapterId) this.lastRule.delete(chapterId);
    else this.lastRule.clear();
  }

  async ask(
    mentorId: MentorId,
    question: string,
    _snapshot: SimulationSnapshot,
  ): Promise<MentorMessage> {
    const persona = PERSONAS[mentorId];
    const q = normalize(question);
    if (!q) return makeMessage(OUT_OF_SCOPE, 'curious');

    const exact = persona.quickAsks.find((a) => normalize(a.question) === q);
    if (exact) return makeMessage(exact.answer, 'curious');

    // 长词优先：命中的专有名词越长权重越高；单个泛词（长度 1）一律不参与匹配。
    const scoreOf = (terms: string[]): number => {
      let score = 0;
      for (const term of terms) {
        const t = normalize(term);
        if (t.length >= 2 && q.includes(t)) score += t.length * t.length;
      }
      return score;
    };

    let bestAnswer: string | null = null;
    let bestScore = 0;
    for (const ask of persona.quickAsks) {
      const score = scoreOf(ask.keywords) * 1.2;
      if (score > bestScore) {
        bestScore = score;
        bestAnswer = ask.answer;
      }
    }
    for (const entry of KNOWLEDGE) {
      const score = scoreOf(entry.terms) * (entry.mentor === mentorId ? 1.2 : 1);
      if (score > bestScore) {
        bestScore = score;
        bestAnswer = entry.answer;
      }
    }

    if (bestAnswer !== null) return makeMessage(bestAnswer, 'curious');
    return makeMessage(OUT_OF_SCOPE, 'curious');
  }
}

export const localMentor = new LocalReactiveMentor();