import type { ChapterId } from '../types/game';

export interface ChapterMeta {
  id: ChapterId;
  index: number;
  slug: string;
  navLabel: string;
  titleZh: string;
  titleEn: string;
  mentorLabel: string;
  topics: [string, string];
  accent: string;
}

export const CHAPTERS: ChapterMeta[] = [
  {
    id: 'pierce',
    index: 1,
    slug: 'ch1',
    navLabel: '01 频谱与采样',
    titleZh: '声音与采样',
    titleEn: 'Sound & Sampling',
    mentorLabel: 'John R. Pierce · 贝尔实验室',
    topics: ['傅里叶谐波', '奈奎斯特采样'],
    accent: '#2563eb',
  },
  {
    id: 'armstrong',
    index: 2,
    slug: 'ch2',
    navLabel: '02 调频与抗噪',
    titleZh: '风暴与调频',
    titleEn: 'Storm & Frequency Modulation',
    mentorLabel: 'Edwin H. Armstrong · 哥伦比亚大学',
    topics: ['限幅器与抗噪', '卡森带宽与门限'],
    accent: '#d97706',
  },
  {
    id: 'pasupathy',
    index: 3,
    slug: 'ch3',
    navLabel: '03 部分响应与MSK',
    titleZh: '化干扰为艺术',
    titleEn: 'Taming Interference',
    mentorLabel: 'S. Pasupathy · 多伦多大学',
    topics: ['部分响应 1+D', '连续相位 MSK'],
    accent: '#059669',
  },
  {
    id: 'hamming',
    index: 4,
    slug: 'ch4',
    navLabel: '04 汉明纠错',
    titleZh: '三个圆的秘密',
    titleEn: 'The Secret of Three Circles',
    mentorLabel: 'Richard Hamming · 贝尔实验室',
    topics: ['汉明距离', '奇偶校验与伴随式'],
    accent: '#4f46e5',
  },
  {
    id: 'shannon',
    index: 5,
    slug: 'ch5',
    navLabel: '05 信息与极限',
    titleZh: '信息与物理红线',
    titleEn: 'Information & Physical Limits',
    mentorLabel: 'Claude Shannon · 贝尔实验室 / MIT',
    topics: ['信息熵与哈夫曼', '香农信道容量'],
    accent: '#dc2626',
  },
];

export const CHAPTER_BY_ID: Record<ChapterId, ChapterMeta> = CHAPTERS.reduce(
  (acc, c) => {
    acc[c.id] = c;
    return acc;
  },
  {} as Record<ChapterId, ChapterMeta>,
);

export const CHAPTER_BY_SLUG: Record<string, ChapterMeta> = CHAPTERS.reduce(
  (acc, c) => {
    acc[c.slug] = c;
    return acc;
  },
  {} as Record<string, ChapterMeta>,
);