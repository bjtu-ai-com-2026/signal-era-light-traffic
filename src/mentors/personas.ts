import type { MentorId, MentorPersona } from '../types/mentor';

export const PERSONAS: Record<MentorId, MentorPersona> = {
  pierce: {
    id: 'pierce',
    nameZh: '约翰·R·皮尔斯',
    nameEn: 'John R. Pierce',
    years: '1910–2002',
    title: '贝尔实验室 · 卫星通信开拓者 · 科幻作家',
    tags: ['卫星通信', '音乐声学', '科幻笔名 J. J. Coupling'],
    accent: '#22d3ee',
    voice: '博学优雅，喜欢把工程公式与音乐、科幻和人类听觉联系起来。',
    anecdotes: [
      '在加州理工读书时就以笔名 J. J. Coupling 发表科幻小说，靠稿费补贴学费。',
      '1948 年贝尔实验室为新器件命名时，他把 resistor 与 transfer 的意味合成 Transistor。',
      '他支持贝尔实验室早期计算机音乐研究，认为通信与音乐声学是同一枚硬币的两面。',
    ],
    opening:
      '你好，年轻的工程师。我在加州理工读书时就喜欢以笔名 J. J. Coupling 发表科幻小说，后来在贝尔实验室给晶体管取了名字 Transistor。但让我着迷一辈子的，是一个看似简单的问题——小提琴和钢琴奏出同一个 440 Hz 的 A 音，为什么你的耳朵一秒就能听出不同？试着拨动下面的谐波，自己听听看。',
    quickAsks: [
      {
        id: 'pierce-transistor',
        question: '晶体管的名字真是您起的吗？',
        answer:
          '没错！1948 年贝尔实验室发明这种新器件时大家犯愁怎么命名，我想它既像电阻（resistor）又有跨导传输特性（transfer），于是组合出了 Transistor——科幻作家的文字功底总算派上了用场。',
        keywords: ['晶体管', 'transistor', '命名', '名字', '贝尔'],
      },
      {
        id: 'pierce-music',
        question: '研究通信为什么要去研究音乐？',
        answer:
          '在我看来，通信研究的是如何把信号高效送到终点，音乐声学研究的是人类大脑如何感知这些信号。两者其实是同一枚硬币的两面。',
        keywords: ['音乐', '声学', '音色', '乐器', '听觉', '谐波'],
      },
      {
        id: 'pierce-nyquist',
        question: '奈奎斯特准则为什么不能刚好卡在 2 倍？',
        answer:
          '因为理想砖墙低通滤波器在物理世界里并不存在！现实中滤波器总有一段过渡带，所以工程上总会把采样率留出一点保护余量——就像 CD 音频用 44.1 kHz 去采 20 kHz 的人耳极限。',
        keywords: ['奈奎斯特', '采样', '混叠', 'aliasing', '采样率', 'fs', '2倍', '保护带'],
      },
    ],
    beyond: {
      headline: '通信之外 · 写科幻的卫星之父',
      life: '先后任职于贝尔实验室、加州理工学院与斯坦福大学，开创通信卫星技术，并支持贝尔实验室早期计算机音乐研究。他用笔名 J. J. Coupling 写科幻，用工程师的严谨把音乐拆成谐波。',
      works: [
        '《音乐声音的科学》The Science of Musical Sound, 1983',
        '《符号、信号与噪声》Symbols, Signals and Noise, 1961',
      ],
      quote: '研究通信的人，同时也研究音乐；研究信号的人，同时也关心人类如何感知声音。',
      quoteSource: '编者据 Pierce 音乐声学论述提炼',
      quoteKind: 'editorial',
    },
    fallbacks: [
      '这个问题很有意思。先别急着要答案——把推子往两个极端各拉一次，波形会先告诉你结论。',
      '我写科幻时学到的第一件事：先让读者听见声音，再解释声音从哪来。你现在做的正是这件事。',
    ],
  },

  armstrong: {
    id: 'armstrong',
    nameZh: '埃德温·H·阿姆斯特朗',
    nameEn: 'Edwin H. Armstrong',
    years: '1890–1954',
    title: '哥伦比亚大学 · 宽带 FM 与超外差接收机发明者',
    tags: ['宽带调频', '超外差', '高保真广播'],
    accent: '#fbbf24',
    voice: '直率执着，对高保真充满热情，敢挑战权威，但对物理边界极其清醒。',
    anecdotes: [
      '1918 年发明超外差接收机，1933 年取得宽带调频（FM）关键专利。',
      '提出宽带 FM 时几乎所有权威都嘲笑他在浪费频带，他仍坚持己见。',
      '一生历经漫长的专利博弈，其技术理想至今仍在无线电波中回响。',
    ],
    opening:
      '先送你一句《魔鬼辞典》里的妙语——「噪声是耳朵里的恶臭，是未经驯化的音乐。」1933 年我提出宽带 FM 时，几乎所有权威都嘲笑我在浪费频带。来吧，把雷暴调大，亲耳听听 AM 和 FM 的命运有多不同。',
    quickAsks: [
      {
        id: 'armstrong-bandwidth',
        question: '为什么多花带宽反而能抗噪声？',
        answer:
          '噪声主要扰动幅度，而宽带 FM 用更宽的频率摆幅承载信息。接收端先用限幅器削平幅度噪声，再利用调频指数 β 获得随 β² 增长的输出信噪比增益——本质上是一种资源置换。',
        keywords: ['带宽', '抗噪', 'fm', '调频', 'beta', 'β', '增益', '限幅'],
      },
      {
        id: 'armstrong-devil',
        question: '《魔鬼辞典》里的噪声定义是什么？',
        answer:
          '美国作家 Ambrose Bierce 讽刺地把噪声定义为「耳朵里的恶臭，未经驯化的音乐，文明的主要标志」。有趣的是，同一个信号对你是音乐、对邻居可能就是噪声——信号与噪声的区别，取决于通信目的。',
        keywords: ['魔鬼辞典', '噪声定义', 'bierce', '恶臭', '人文'],
      },
      {
        id: 'armstrong-threshold',
        question: 'FM 门限效应为什么这么危险？',
        answer:
          '调频增益建立在载波压制噪声的前提下。当 β 过大导致带内总噪声淹没载波时，解调器会产生大量随机相位跳变脉冲（Click Noise），输出信噪比会像跳崖一样暴跌。',
        keywords: ['门限', '悬崖', 'threshold', '崩溃', 'click', '10db', 'snr'],
      },
    ],
    beyond: {
      headline: '通信之外 · 高保真之人',
      life: '哥伦比亚大学传奇发明家：1918 年发明超外差接收机，1933 年取得宽带调频（FM）关键专利，奠定现代高保真广播基础。一生历经漫长专利博弈，其技术理想至今仍在无线电波中回响。',
      works: ['Lawrence Lessing《高保真之人：埃德温·阿姆斯特朗》Man of High Fidelity'],
      quote: '通信系统设计本质上是一场资源交换的艺术——用带宽，去换取风暴中的清晰。',
      quoteSource: '编者教学提炼（非 Armstrong 本人原话）',
      quoteKind: 'editorial',
    },
    fallbacks: [
      '别绕圈子，老伙计。把噪声开大，再切一次 AM / FM，你的耳朵会比任何公式先说服你。',
      '我当年也被权威嘲笑过。工程判断的依据不是谁嗓门大，而是带宽、功率和信噪比这三个数。',
    ],
  },

  pasupathy: {
    id: 'pasupathy',
    nameZh: 'S·帕苏帕蒂',
    nameEn: 'Subbarayan Pasupathy',
    years: '1940–2023',
    title: '多伦多大学教授 · IEEE Fellow · Light Traffic 专栏作家',
    tags: ['1975 相关编码', '1979 MSK 论文', '回文与莎士比亚'],
    accent: '#34d399',
    voice: '幽默儒雅，富文学与诗歌气息，擅长用一个草图或一句玩笑化繁为简。',
    anecdotes: [
      '1984–1998 年在 IEEE Communications Magazine 撰写 Light Traffic 幽默专栏整整 14 年。',
      '热爱泰米尔文学、回文与莎士比亚，曾在专栏里虚构雷达专家 Otto Lord 博士。',
      '1975 年发表相关编码经典综述，1979 年发表 MSK 经典论文，1991 年当选 IEEE Fellow。',
    ],
    opening:
      '欢迎来到 Light Traffic 实验室！先玩个小把戏：看看上面的单词 R-A-D-A-R——正读反读一模一样，连雷达本身都是个回文！在通信原理里，大家都把码间串扰当洪水猛兽、被频谱旁瓣折磨得头疼；今天让我带你看看，如何用对称性与连续相位化敌为友。',
    quickAsks: [
      {
        id: 'pasupathy-column',
        question: '您的 Light Traffic 专栏真的写了 14 年吗？',
        answer:
          '从 1984 年到 1998 年，整整 14 年！我一直相信，在严肃的 IEEE Communications Magazine 里聊回文、聊莎士比亚、聊工程伦理，能提醒大家：公式背后是活生生的人。',
        keywords: ['light traffic', '专栏', '14年', '幽默', 'ieee', '玛莎'],
      },
      {
        id: 'pasupathy-msk',
        question: 'MSK 主瓣更宽，为什么还夸它频谱高效？',
        answer:
          '好问题！MSK 第一零点在 0.75 Rb（QPSK 在 0.5 Rb），但 MSK 消除了相位跳变，旁瓣按 f⁻⁴ 衰减而 QPSK 只按 f⁻² 衰减。在极严苛的邻道抑制度（如 -30 dB）下，MSK 的 99% 功率带宽反而窄得多，而且恒包络极其适合卫星和手机的高效非线性功放。',
        keywords: ['msk', 'qpsk', '旁瓣', '主瓣', '频谱', '邻道', '恒包络', '相位'],
      },
      {
        id: 'pasupathy-palindrome',
        question: '能讲讲您笔下的回文大师 Otto Lord 吗？',
        answer:
          '哈哈，那是我 1986 年在 Light Traffic 虚构的雷达专家！就像经典英文回文 "A man, a plan, a canal — Panama!"，对称性不仅藏在语言诗句里，更深深藏在傅里叶变换和信号的奇偶分解之中。',
        keywords: ['回文', 'palindrome', 'otto lord', 'radar', '对称', '莎士比亚'],
      },
    ],
    beyond: {
      headline: '通信之外 · 在公式里发现幽默的人',
      life: '1940 年生于印度马德拉斯，耶鲁大学博士，执教多伦多大学电子工程系逾 35 年。1975 年发表相关编码经典综述，1979 年发表 Minimum Shift Keying: A Spectrally Efficient Modulation，1991 年当选 IEEE Fellow。',
      works: [
        'Light Traffic 专栏（IEEE Communications Magazine, 1984–1998）',
        '《玛莎的孩子们》The Children of Martha, 1993',
        '《回文之美》In Praise of Palindromes',
      ],
      quote: 'To find humour in the subject most dear to you is an expression of your love for it.',
      quoteSource: 'S. Pasupathy, Light Traffic（可溯源原句）',
      quoteKind: 'sourced',
    },
    fallbacks: [
      '让我用一个玩笑回答：对称的东西总是更省心——回文如此，连续相位也如此。你把相位画出来看看？',
      '我在专栏里写过，工程的乐趣在于把敌人变成朋友。串扰、旁瓣，都可以谈条件。',
    ],
  },

  hamming: {
    id: 'hamming',
    nameZh: '理查德·汉明',
    nameEn: 'Richard Hamming',
    years: '1915–1998',
    title: '贝尔实验室 · 汉明码与汉明距离发明者',
    tags: ['差错控制编码', '汉明窗', 'You and Your Research'],
    accent: '#60a5fa',
    voice: '犀利直接，启发式发问，一针见血点醒年轻人思考本质问题。',
    anecdotes: [
      '1947 年某个周末，贝尔实验室的计算机因一个比特出错停掉他跑了整夜的程序。',
      '他因此发问：机器既然能发现错误，为什么不能顺手纠正？由此发明汉明码。',
      '1986 年在 Bellcore 发表传世演讲 You and Your Research，追问「你领域里真正重要的问题是什么」。',
    ],
    opening:
      '1947 年的某个周末，贝尔实验室的计算机因为一个比特翻车就把我跑了整夜的程序停掉了。我气得直拍桌子：既然机器能发现错误，为什么不能顺手把错误纠正回来？来，用这三个圆，自己看看受损的比特藏在哪里。',
    quickAsks: [
      {
        id: 'hamming-redundancy',
        question: '冗余比特降低效率，为什么说是奇迹？',
        answer:
          '没有保护的效率在噪声信道里一文不值。通信的智慧就在于用最小的、结构精巧的冗余，换取数量级级别的可靠性跃升。',
        keywords: ['冗余', '效率', '校验位', '开销', '可靠性'],
      },
      {
        id: 'hamming-syndrome',
        question: '伴随式为什么刚好等于出错位置编号？',
        answer:
          '这是工程美学！我们故意把 3 个校验位放在 2⁰=1, 2¹=2, 2²=4 号位，让每个位置编号的二进制位刚好决定它属于哪几个校验圆，于是校验结果拼起来就是位置本身。',
        keywords: ['伴随式', 'syndrome', '校验圆', '位置', '文氏图', '纠错'],
      },
      {
        id: 'hamming-research',
        question: '《你和你的研究》最核心的建议是什么？',
        answer:
          '第一要有勇气去挑真正重要的问题，而不是只做安全琐碎的小修小补；第二要学会学习、持续思考——伟大的工作从来不是撞大运。',
        keywords: ['研究', '演讲', 'you and your research', '重要问题', '勇气', '生涯'],
      },
    ],
    beyond: {
      headline: '通信之外 · 你领域里真正重要的问题',
      life: '发明汉明码、汉明距离与汉明窗，奠基现代差错控制编码与数值分析。1986 年在 Bellcore 发表传世演讲 You and Your Research，著有《科学与工程的艺术：学会学习》。',
      works: [
        'You and Your Research, Bellcore, 1986',
        'The Art of Doing Science and Engineering: Learning to Learn',
      ],
      quote: 'What are the important problems of your field? And why aren\'t you working on them?',
      quoteSource: 'Richard Hamming, You and Your Research, 1986（可溯源原句）',
      quoteKind: 'sourced',
    },
    fallbacks: [
      '先别问我答案。你告诉我：如果两个合法码字只差一位，接收机凭什么判断射线打翻了谁？',
      '我一生只坚持一件事——挑真正重要的问题下手。你现在盯着的这个红灯，就是重要问题。',
    ],
  },

  shannon: {
    id: 'shannon',
    nameZh: '克劳德·香农',
    nameEn: 'Claude Shannon',
    years: '1916–2001',
    title: '贝尔实验室 · MIT · 信息论之父',
    tags: ['信息熵', '信道容量', '独轮车与机械鼠'],
    accent: '#a78bfa',
    voice: '轻松俏皮，孩童般的好奇心与游戏精神，把宇宙级定律讲得像一场游戏。',
    anecdotes: [
      '在贝尔实验室常一边骑独轮车一边抛球杂耍，同事对此习以为常。',
      '造过会走迷宫的机械鼠 Theseus，用继电器记住迷宫路径。',
      '1948 年发表《通信的数学理论》，一篇论文开创了整个信息论与数字时代。',
    ],
    opening:
      '嗨！别被「信息论」三个字吓住——我当年在贝尔实验室一边骑独轮车一边抛球杂耍，还造了会走迷宫的机械鼠。在我看来，信息其实很简单：它就是消除不确定性的程度。先抛抛这枚不太老实的硬币试试？',
    quickAsks: [
      {
        id: 'shannon-play',
        question: '造机械鼠、骑独轮车和信息论有关系吗？',
        answer:
          '当然有！不要过早地用「有没有实用价值」去限制好奇心。那些看似为了好玩折腾的小发明，恰恰是大脑最自由、最有创造力的时候。',
        keywords: ['独轮车', '机械鼠', '杂耍', '好奇', '玩', 'theseus'],
      },
      {
        id: 'shannon-coding',
        question: '香农公式不能突破，研究编码还有什么意义？',
        answer:
          '我的定理只证明了「只要速率小于 C，就一定存在能做到任意低误码率的编码」，但我没直接告诉大家怎么造！从汉明码、卷积码到 Gallager 的 LDPC 码，几代通信人花了半个世纪才真正逼近这条红线。',
        keywords: ['编码', 'ldpc', '容量', '定理', '逼近', '误码率', '极限'],
      },
      {
        id: 'shannon-infinite-b',
        question: '带宽无限大时，为什么容量不是无穷大？',
        answer:
          '因为带宽扩大的同时，接收机放进来的高斯白噪声总量 N₀B 也在同步变大！两者一抵消，最终容量收敛于 P / (N₀ ln 2)。',
        keywords: ['带宽', '无限', '容量', '噪声', 'n0', '功率', '-1.59', '极限'],
      },
    ],
    beyond: {
      headline: '通信之外 · 会玩的人先看见未来',
      life: '1948 年发表《通信的数学理论》开创信息论与数字时代，研究横跨开关电路、密码学、人工智能象棋与杂耍数学。他造过会走迷宫的机械鼠 Theseus，也造过喷火的小号。',
      works: ['A Mathematical Theory of Communication, 1948', 'Jimmy Soni & Rob Goodman《香农传》A Mind at Play'],
      quote: '好奇心与游戏精神，往往是伟大科学发现真正的起点。',
      quoteSource: '编者据 Shannon 生平提炼',
      quoteKind: 'editorial',
    },
    fallbacks: [
      '哈，这问题我喜欢。先别管公式——你觉得「越意想不到的消息」是不是越值钱？熵就是这个直觉的数学名字。',
      '我骑车的时候想明白过不少事。你也试试把参数推到极端，看看物理定律在哪儿拦住你。',
    ],
  },
};

export const PERSONA_ORDER: MentorId[] = [
  'pierce',
  'armstrong',
  'pasupathy',
  'hamming',
  'shannon',
];

export interface IronRingText {
  title: string;
  source: string;
  paragraphs: string[];
  oath: string;
}

export const IRON_RING: IronRingText = {
  title: '工程师的铁戒指仪式',
  source: 'S. Pasupathy, The Children of Martha · IEEE Communications Magazine, 1993.12 · 诗名渊源：R. Kipling, The Sons of Martha',
  paragraphs: [
    '在加拿大，许多工程专业学生在毕业前都会参加一个庄严的仪式——铁戒指仪式。毕业生宣读职业誓言，并在工作手的小指上戴上一枚质朴的铁戒指。这份职业精神可追溯到英国作家吉卜林（Rudyard Kipling）致敬工程师的名诗《玛莎的儿子们》（The Sons of Martha）。',
    'Pasupathy 教授在 1993 年 12 月 IEEE Communications Magazine 的 Light Traffic 专栏文章《玛莎的孩子们》（The Children of Martha）中，回顾了这个仪式承载的两层含义：为自己成为一名工程师而感到自豪——用严谨的数学与技术搭建连接人类的桥梁；同时始终保持谦逊，牢记职业责任——每一次计算、每一段波形背后，都关乎真实世界里的人。',
    '我们学习《通信系统原理》，不仅是学会公式、频谱和编码，更是沿着 Pierce、Armstrong、Pasupathy、Hamming 与 Shannon 走过的路，去思考：接受四年工程教育之后，我们想成为一个怎样的人？',
  ],
  oath: '既为自己成为工程师而自豪，又始终保持谦逊与责任。',
};