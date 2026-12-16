import type { CardId, ChapterId } from '../types/game';

export interface InsightQuestion {
  prompt: string;
  options: string[];
  correct: number;
  wrongNotes: string[];
}

export interface KnowledgeCard {
  id: CardId;
  chapter: ChapterId;
  act: 'prep1' | 'prep2';
  nameZh: string;
  nameEn: string;
  oneLiner: string;
  formula: string;
  mapping: string;
  textbook: string;
  anchor: string;
  hints: [string, string];
  /** 综合实战专属线索，绝不复用前置幕的线索 */
  bossHints: [string, string];
  /** 实战第二回合的专属线索（如先滤后采的采样回合） */
  bossHints2?: [string, string];
  insight: InsightQuestion;
}

export const KNOWLEDGE_CARDS: KnowledgeCard[] = [
  {
    id: 'fourier',
    chapter: 'pierce',
    act: 'prep1',
    nameZh: '傅里叶级数与谐波频谱',
    nameEn: 'Fourier Series & Harmonic Spectrum',
    oneLiner: '音色，就是各次谐波的振幅配比。',
    formula: 'x(t) = Σ Aₖ · sin(2π k f₀ t)',
    mapping: '你推动的三根推子就是 A₁ / A₂ / A₃，波形的凹凸随配比一起改变。',
    textbook: '《通信原理》信号与频谱分析',
    anchor: '乐器音色合成 · 语音参数编码',
    hints: [
      '先只听目标乐器，再听你的声音：明暗差别出现在哪一段？',
      '盯着两条波形一个周期内的凹凸：多出来的小起伏，是谁加上去的？',
    ],
    bossHints: [
      '看黑曜频谱：珊瑚红那根是尖啸，蓝色两根是音乐。红线现在落在谁的右边？',
      '滤完之后最高频只剩你设的 fc。回忆采样定理，折返线要罩住整段带宽才不混叠。',
    ],
    insight: {
      prompt: '两件乐器演奏同一个 440 Hz 的音符，为什么耳朵能听出音色不同？',
      options: ['它们的基频其实不一样', '它们包含的各次谐波振幅比例不同', '只是响度大小不同'],
      correct: 1,
      wrongNotes: [
        '基频都是 440 Hz，音高相同——差别不在这里，再看看一个周期内的形状。',
        '',
        '响度只改变整体幅度，波形形状不变。看看那些小起伏是谁贡献的。',
      ],
    },
  },
  {
    id: 'nyquist',
    chapter: 'pierce',
    act: 'prep2',
    nameZh: '奈奎斯特采样定理',
    nameEn: 'Nyquist Sampling Theorem',
    oneLiner: '快门必须严格快过最高频率的两倍。',
    formula: 'f_s > 2 f_max',
    mapping: '你把采样快门拉快之后，那条慢吞吞的假波就彻底消失了。',
    textbook: '《通信原理》模拟信号的数字化',
    anchor: 'CD 44.1 kHz · 抗混叠前置滤波',
    hints: [
      '注意那条慢波：它的周期和原波差了几倍？采样点是不是漏掉了波峰？',
      '把采样点和原波峰对齐数一数：一个原波周期里至少要落几个点？恰好踩在零点上会怎样？',
    ],
    bossHints: [
      '看黑曜频谱：珊瑚红那根是尖啸，蓝色两根是音乐。红线现在落在谁的右边？',
      '把红线往左挪一点，红柱会矮下去；挪过头蓝柱也会矮——找那个只压红柱的位置。',
    ],
    bossHints2: [
      '看那条会跟着滑块跑的折返线 fs/2，它现在在低通红线的左边还是右边？',
      '真实滤波器有过渡带，fc 附近还有残余。把折返线推到红线右侧再留一点余量。',
    ],
    insight: {
      prompt: '原信号 800 Hz。要无失真还原，采样频率与信号最高频率必须满足什么关系？',
      options: ['只要等于最高频率就行', '恰好等于 2 倍即可', '必须严格大于 2 倍'],
      correct: 2,
      wrongNotes: [
        '等于最高频率时每周期只落一个点，连波峰波谷都分不开。',
        '恰好 2 倍时采样点可能全踩在零点上，波形会整条消失——试试正好 1600 Hz。',
        '',
      ],
    },
  },
  {
    id: 'fm-limiter',
    chapter: 'armstrong',
    act: 'prep1',
    nameZh: '宽带调频抗噪原理',
    nameEn: 'Wideband FM Noise Immunity',
    oneLiner: '恒包络 FM 把信息藏在频率里，限幅削平幅度毛刺不伤音乐。',
    formula: 'SNR_o,FM = (3/2) β² γ',
    mapping: '你打开限幅器削平幅度毛刺，AM 连信息一起削没了，FM 反而更清澈。',
    textbook: '《通信原理》角度调制系统',
    anchor: '调频广播 · 限幅器 + 鉴频器',
    hints: [
      '分别在两种调制下打开同一个开关，听一听：谁的音乐还在，谁连音乐都没了？',
      '想一想信息写在波形的哪个部位——幅度被削平时，哪种调制的信息毫发无损？',
    ],
    bossHints: [
      '看画布右上的输出 dB 读数和右下的门限状态：现在是「守在门限之上」还是「已跌破」？',
      '再看控件区：带宽条越没越过暖金刻度？功率读数有没有变红超过电池红线？',
    ],
    insight: {
      prompt: '打开限幅器削平幅度毛刺后，为什么 FM 声音变干净了，而 AM 却连声音本身都被破坏了？',
      options: [
        'AM 把信息藏在幅度里，而 FM 把信息藏在频率变化中且幅度恒定',
        'FM 的发射功率更大',
        '限幅器只对高频信号起作用',
      ],
      correct: 0,
      wrongNotes: [
        '',
        '两者用的是同一份噪声和同一档功率，差别不在强弱。看看信息写在波形哪儿。',
        '限幅器对两种信号都削幅度。区别在于被削掉的东西里，有没有信息。',
      ],
    },
  },
  {
    id: 'carson-threshold',
    chapter: 'armstrong',
    act: 'prep2',
    nameZh: '卡森带宽与 FM 门限效应',
    nameEn: "Carson's Rule & FM Threshold",
    oneLiner: '带宽换抗噪，但过宽会跌破门限。',
    formula: 'B_FM ≈ 2(β + 1) f_m',
    mapping: '你把频偏一路拉大，越过悬崖后输出反而断崖式暴跌。',
    textbook: '《通信原理》调频系统性能分析',
    anchor: '广播频道 200 kHz 频带规划',
    hints: [
      '同时盯住两条线：输出音质那条，和输入信噪比那条虚线。它们谁先出事？',
      '带宽条变宽时，接收机放进来的噪声总量怎么变？载波还压得住它吗？',
    ],
    bossHints: [
      '看画布右上的输出 dB 读数和右下的门限状态：现在是「守在门限之上」还是「已跌破」？',
      '再看控件区：带宽条越没越过暖金刻度？功率读数有没有变红超过电池红线？',
    ],
    insight: {
      prompt: '为什么调频指数 β 拉得过大，输出音质反而会突然断崖式崩溃？',
      options: [
        '带宽变宽放进了过多带内噪声，输入信噪比跌破门限导致解调崩盘',
        '频偏太大导致发射机过热',
        'β 越大调制器精度越低',
      ],
      correct: 0,
      wrongNotes: [
        '',
        '这是纯数学仿真，没有热效应。看看输入信噪比那条虚线和门限红线的关系。',
        '调制器精度是理想的。真正变化的是接收机放进来的噪声总量。',
      ],
    },
  },
  {
    id: 'partial-response',
    chapter: 'pasupathy',
    act: 'prep1',
    nameZh: '部分响应系统 / 相关编码 (1+D)',
    nameEn: 'Partial Response Signalling',
    oneLiner: '不消灭串扰，而是引入已知的串扰。',
    formula: 'H(D) = 1 + D,  h(t) ~ O(1/t²)',
    mapping: '你换成可控叠加方案后，带宽没有变宽，三只眼睛却稳稳睁开了。',
    textbook: '《通信原理》数字基带传输',
    anchor: 'Pasupathy 1975 相关编码综述',
    hints: [
      '先看冲激响应的拖尾：它衰减得快不快？相邻码元为什么会互相污染？',
      '既然完全消除串扰要付出带宽代价，能不能让串扰变成「已知量」再减掉？',
    ],
    bossHints: [
      '同时盯住两条曲线：相关系数什么时候真正穿过零？主瓣边缘又落在哪？',
      '正交的候选点不止一个。把主瓣半宽和预算比一比，哪个才是「最小」的那个？',
    ],
    insight: {
      prompt: '部分响应（相关编码 1+D）破解「带宽窄」与「抗抖动」两难的核心智慧是什么？',
      options: [
        '把采样时刻取得更密',
        '把发送功率提高一倍',
        '有控制地引入已知的相邻码元叠加，换取拖尾按 1/t² 急速收敛',
      ],
      correct: 2,
      wrongNotes: [
        '采样密度不是这里的关键，带宽极限也没变。看看拖尾的衰减速度。',
        '功率与码间串扰无关。注意「串扰还在，但变得可预测」这件事。',
        '',
      ],
    },
  },
  {
    id: 'msk',
    chapter: 'pasupathy',
    act: 'prep2',
    nameZh: '最小频移键控 (MSK)',
    nameEn: 'Minimum Shift Keying',
    oneLiner: '相位连续，旁瓣就掉得快。',
    formula: 'h = Δf · T_b = 0.5,  S(f) ~ f⁻⁴',
    mapping: '你亲手拨出一次相位急刹车，再换成平滑方案，旁瓣立刻沉降下去。',
    textbook: '《通信原理》数字频带传输',
    anchor: 'Pasupathy 1979 MSK 论文 · GMSK',
    hints: [
      '盯着相位轨迹的拐角：哪一次拨动让它出现了直角折返？',
      '频谱旁瓣是相位不连续的代价。要让轨迹处处光滑，相位应该怎么走？',
    ],
    bossHints: [
      '同时盯住两条曲线：相关系数什么时候真正穿过零？主瓣边缘又落在哪？',
      '正交的候选点不止一个。把主瓣半宽和预算比一比，哪个才是「最小」的那个？',
    ],
    insight: {
      prompt: '发射机 B 的频谱旁瓣比 A 沉降得快得多，根本原因是什么？',
      options: [
        'B 的载波频率更高',
        'B 的相位处处连续，没有突跳，因此高频分量按 f⁻⁴ 衰减',
        'B 用了更长的比特周期',
      ],
      correct: 1,
      wrongNotes: [
        '两者载波与比特速率完全相同。差别只在相位轨迹的形状。',
        '',
        '比特周期一样。回想你刚才在 A 里看到的那个直角折返。',
      ],
    },
  },
  {
    id: 'hamming-distance',
    chapter: 'hamming',
    act: 'prep1',
    nameZh: '汉明距离与纠错能力',
    nameEn: 'Hamming Distance',
    oneLiner: '码字离得够远，才认得出谁被打翻。',
    formula: 'd_min ≥ 2t + 1',
    mapping: 'd=2 时三个合法码字等距、无法判决；d=3 时最近码字唯一，一位错必可纠。',
    textbook: '《通信原理》差错控制编码',
    anchor: '分组码最小距离设计',
    hints: [
      '把收到的那个点，分别和每个绿色合法码字比一比：各差几步？',
      '如果最近的好几个码字都一样近，接收机凭什么替发信人做决定？',
    ],
    bossHints: [
      '先只看颜色：哪些圆是红的（奇数），哪些圆是绿的（偶数）？',
      '找出同时落在所有红圆内、却不落在任何绿圆内的那一个位置。',
    ],
    insight: {
      prompt: '信道翻错 1 位后要想唯一纠错，任意两个合法码字之间至少得相差几位？',
      options: ['至少 1 位', '至少 2 位', '至少 3 位'],
      correct: 2,
      wrongNotes: [
        '只差 1 位的话，翻一位就直接变成另一个合法码字，接收机根本发现不了。',
        '差 2 位时能发现出错，但受损点到两个码字都是 1 步——正是你在甲集看到的歧义。',
        '',
      ],
    },
  },
  {
    id: 'hamming-syndrome',
    chapter: 'hamming',
    act: 'prep2',
    nameZh: '汉明(7,4) 码与伴随式译码',
    nameEn: 'Hamming(7,4) & Syndrome Decoding',
    oneLiner: '受损位只在红圆交集里；红绿组合就是它的门牌号。',
    formula: '(s₄ s₂ s₁)₂ = 出错位号',
    mapping: '你靠红圆交集夹出的那个位置，正是三个圆奇偶结果拼成的二进制数。',
    textbook: '《通信原理》线性分组码',
    anchor: '汉明(7,4) · ECC 内存纠错',
    hints: [
      '先只看颜色：哪些圆是红的（奇数），哪些圆是绿的（偶数）？',
      '找出同时落在所有红圆内、却不落在任何绿圆内的那一个位置。',
    ],
    bossHints: [
      '这一帧没有任何提示位号。先数三个圆里 1 的个数，判断谁变成了奇数。',
      '红圆交集里只可能有一个位置。修好之后想想：如果同时错两位，译码器会怎么判？',
    ],
    insight: {
      prompt: '已知只错了 1 位。某颗比特落在亮绿灯的正常圆里，它可能是受损位吗？',
      options: [
        '不可能，绿灯圆里 1 的个数正常，受损位一定只落在红圆交集内',
        '可能，绿灯只说明这个圆暂时没报警',
        '要看它在几个圆里，落在两个圆里就有可能',
      ],
      correct: 0,
      wrongNotes: [
        '',
        '只错 1 位时，罩住受损位的每个圆都会变奇数。绿灯说明这个圆没被波及。',
        '关键不是落在几个圆里，而是这些圆是红是绿。',
      ],
    },
  },
  {
    id: 'entropy-huffman',
    chapter: 'shannon',
    act: 'prep1',
    nameZh: '信息熵与平均惊讶度',
    nameEn: 'Entropy & Average Surprise',
    oneLiner: '越猜不到的结果，携带的信息越多。',
    formula: 'H = -Σ p log₂ p,  H ≤ L < H + 1',
    mapping: '公平硬币每次都要猜，熵 1.000 bit；拨到 0.90 后几乎不用猜，熵掉到 0.469 bit。',
    textbook: '《通信原理》信息论基础',
    anchor: '延伸：哈夫曼给高概率符号配短码，H ≤ L < H+1',
    hints: [
      '先预测再抛：哪种硬币让你几乎每次都能猜中？猜中时你有多惊讶？',
      '把两次的理论熵读数摆在一起比：几乎确定的那枚，比完全猜不到的那枚低了多少？',
    ],
    bossHints: [
      '两条滑块能拉到的范围，比红线允许的大得多。先看清红线在哪。',
      '速率不够时，加带宽和加功率都有效——但哪一条先撞上预算？',
    ],
    insight: {
      prompt: '下面哪种硬币抛掷结果包含的平均信息量（熵）最大？',
      options: [
        'p = 0.95 的偏斜硬币（几乎每次都是正面）',
        'p = 0.50 的公平硬币（完全猜不到）',
        'p = 0.05 的极偏硬币（几乎每次都是反面）',
      ],
      correct: 1,
      wrongNotes: [
        '几乎每次都是正面，你早就猜到了——告诉你结果几乎没有惊讶度，熵很低。',
        '',
        '和 0.95 一样确定，只是换了个方向。越确定，熵越低。',
      ],
    },
  },
  {
    id: 'shannon-limit',
    chapter: 'shannon',
    act: 'prep2',
    nameZh: '香农-哈特利定理与香农极限',
    nameEn: 'Shannon–Hartley Limit',
    oneLiner: '带宽变宽，噪声也一起变多。',
    formula: 'C = B log₂(1 + S/N),  C∞ = P / (N₀ ln 2)',
    mapping: '你拼命向右拉带宽，容量曲线却死死撞在渐近线下方过不去。',
    textbook: '《通信原理》信道容量',
    anchor: '-1.59 dB 功率极限 · 深空链路预算',
    hints: [
      '盯着曲线右端：它还在上涨吗？和那条水平虚线是什么关系？',
      '带宽变宽时，除了信号，接收机还会一起收进来什么？',
    ],
    bossHints: [
      '两条滑块能拉到的范围，比红线允许的大得多。先看清红线在哪。',
      '速率不够时，加带宽和加功率都有效——但哪一条先撞上预算？',
    ],
    insight: {
      prompt: '功率固定时，把带宽拉到无限大，信道容量为什么不会无限增长？',
      options: [
        '因为发射机功率会随带宽下降',
        '因为高频段无法传播',
        '因为噪声功率 N = N₀B 随带宽同步增长，容量收敛到 P/(N₀ln2)',
      ],
      correct: 2,
      wrongNotes: [
        '功率是固定的，这正是本题前提。想想接收端多了什么。',
        '这是理想高斯白噪声信道，不涉及传播特性。',
        '',
      ],
    },
  },
];

export const CARD_BY_ID: Record<CardId, KnowledgeCard> = KNOWLEDGE_CARDS.reduce(
  (acc, c) => {
    acc[c.id] = c;
    return acc;
  },
  {} as Record<CardId, KnowledgeCard>,
);

export function cardsOfChapter(chapter: ChapterId): KnowledgeCard[] {
  return KNOWLEDGE_CARDS.filter((c) => c.chapter === chapter);
}