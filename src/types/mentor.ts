export type MentorId = 'pierce' | 'armstrong' | 'pasupathy' | 'hamming' | 'shannon';

export type StagePhase = 'prep1' | 'prep2' | 'boss';

export type MentorMood = 'curious' | 'warning' | 'humorous' | 'proud';

export type ParamValue = number | string | boolean;

export interface SimulationSnapshot {
  chapterId: MentorId;
  stage: StagePhase;
  params: Record<string, ParamValue>;
  metrics: Record<string, number | boolean>;
  bossCleared: boolean;
}

export interface MentorMessage {
  id: string;
  role: 'mentor' | 'user';
  text: string;
  mood?: MentorMood;
  timestamp: number;
}

export interface MentorProvider {
  readonly mode: 'local' | 'remote-llm';
  reactToState(snapshot: SimulationSnapshot): Promise<MentorMessage | null>;
  ask(
    mentorId: MentorId,
    question: string,
    snapshot: SimulationSnapshot,
    history: MentorMessage[],
  ): Promise<MentorMessage>;
}

export interface QuickAsk {
  id: string;
  question: string;
  answer: string;
  keywords: string[];
}

export interface BeyondCommCard {
  headline: string;
  life: string;
  works: string[];
  quote: string;
  quoteSource: string;
  /** sourced = 可溯源历史原话；editorial = 编者教学提炼，不可当作本人原话引用。 */
  quoteKind: 'sourced' | 'editorial';
}

export interface MentorPersona {
  id: MentorId;
  nameZh: string;
  nameEn: string;
  years: string;
  title: string;
  tags: string[];
  accent: string;
  voice: string;
  /** 可溯源的真实趣闻与风格特点（据 docs/04-humanities-corpus.md 整理） */
  anecdotes: string[];
  opening: string;
  quickAsks: QuickAsk[];
  beyond: BeyondCommCard;
  fallbacks: string[];
}

export interface RemoteMentorConfig {
  endpoint: string;
  apiKey: string;
  model: string;
}

export const MOOD_LABEL: Record<MentorMood, string> = {
  curious: 'CURIOUS',
  warning: 'WARNING',
  humorous: 'HUMOROUS',
  proud: 'PROUD',
};

export const MOOD_COLOR: Record<MentorMood, string> = {
  curious: 'var(--trace-cyan)',
  warning: 'var(--trace-crimson)',
  humorous: 'var(--trace-amber)',
  proud: 'var(--trace-emerald)',
};