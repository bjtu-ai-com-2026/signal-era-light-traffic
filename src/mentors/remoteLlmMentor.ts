import type {
  MentorId,
  MentorMessage,
  MentorProvider,
  RemoteMentorConfig,
  SimulationSnapshot,
} from '../types/mentor';
import { PERSONAS } from './personas';
import { localMentor, makeMessage } from './localReactiveMentor';

const TIMEOUT_MS = 8000;
const MAX_QUESTION = 300;
const MAX_HISTORY = 6;

export interface RemoteProbeResult {
  ok: boolean;
  latencyMs: number;
  detail: string;
}

function resolveEndpoint(endpoint: string): { url: string; serverFunction: boolean } {
  const trimmed = endpoint.trim().replace(/\/+$/, '');
  if (trimmed.startsWith('/')) return { url: trimmed, serverFunction: true };
  if (/\/chat\/completions$/.test(trimmed)) return { url: trimmed, serverFunction: false };
  return { url: `${trimmed}/chat/completions`, serverFunction: false };
}

function buildSystemPrompt(mentorId: MentorId, snapshot: SimulationSnapshot): string {
  const p = PERSONAS[mentorId];
  return [
    `你是 ${p.nameZh}（${p.nameEn}, ${p.years}），${p.title}。`,
    `性格与语气：${p.voice}`,
    '请用中文回答，2–4 句话，温润幽默、直击要点，禁止长篇说教与浮夸鸡汤。',
    '必须结合学生此刻的实时仿真参数给出具体建议，可以引用真实公式与数值。',
    `当前仿真快照：${JSON.stringify(snapshot)}`,
  ].join('\n');
}

function extractText(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null) return null;
  const obj = payload as Record<string, unknown>;
  if (typeof obj.text === 'string' && obj.text.trim()) return obj.text.trim();
  if (typeof obj.reply === 'string' && obj.reply.trim()) return obj.reply.trim();
  const choices = obj.choices;
  if (Array.isArray(choices) && choices.length > 0) {
    const first = choices[0] as Record<string, unknown>;
    const message = first?.message as Record<string, unknown> | undefined;
    if (message && typeof message.content === 'string' && message.content.trim()) {
      return message.content.trim();
    }
  }
  return null;
}

export class RemoteLLMMentor implements MentorProvider {
  readonly mode = 'remote-llm' as const;

  constructor(
    private readonly config: RemoteMentorConfig,
    private readonly fallback: MentorProvider = localMentor,
  ) {}

  /** 状态点拨始终走本地引擎，保证拖滑块时零延迟、零网络抖动。 */
  reactToState(snapshot: SimulationSnapshot): Promise<MentorMessage | null> {
    return this.fallback.reactToState(snapshot);
  }

  async ask(
    mentorId: MentorId,
    question: string,
    snapshot: SimulationSnapshot,
    history: MentorMessage[],
  ): Promise<MentorMessage> {
    try {
      const text = await this.request(mentorId, question, snapshot, history);
      return makeMessage(text, 'curious');
    } catch {
      return this.fallback.ask(mentorId, question, snapshot, history);
    }
  }

  async probe(): Promise<RemoteProbeResult> {
    const started = performance.now();
    try {
      const snapshot: SimulationSnapshot = {
        chapterId: 'pasupathy',
        stage: 'prep1',
        params: {},
        metrics: {},
        bossCleared: false,
      };
      const text = await this.request('pasupathy', '用一句话打个招呼', snapshot, []);
      return {
        ok: true,
        latencyMs: Math.round(performance.now() - started),
        detail: text.slice(0, 60),
      };
    } catch (err) {
      return {
        ok: false,
        latencyMs: Math.round(performance.now() - started),
        detail: err instanceof Error ? err.message : '连接失败',
      };
    }
  }

  private async request(
    mentorId: MentorId,
    question: string,
    snapshot: SimulationSnapshot,
    history: MentorMessage[],
  ): Promise<string> {
    const { url, serverFunction } = resolveEndpoint(this.config.endpoint);
    if (!url) throw new Error('未配置 Endpoint');

    const trimmedQuestion = question.slice(0, MAX_QUESTION);
    const recent = history.slice(-MAX_HISTORY);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (this.config.apiKey) headers.Authorization = `Bearer ${this.config.apiKey}`;

      const body = serverFunction
        ? { mentorId, question: trimmedQuestion, snapshot, history: recent }
        : {
            model: this.config.model || 'qwen-plus',
            max_tokens: 350,
            temperature: 0.8,
            messages: [
              { role: 'system', content: buildSystemPrompt(mentorId, snapshot) },
              ...recent.map((m) => ({
                role: m.role === 'user' ? 'user' : 'assistant',
                content: m.text,
              })),
              { role: 'user', content: trimmedQuestion },
            ],
          };

      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload: unknown = await res.json();
      const text = extractText(payload);
      if (!text) throw new Error('响应格式无法解析');
      return text;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new Error('超过 8 秒未响应');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
}

export function createMentorProvider(settings: {
  mode: 'local' | 'remote-llm';
  endpoint: string;
  apiKey: string;
  model: string;
}): MentorProvider {
  if (settings.mode === 'remote-llm' && settings.endpoint.trim()) {
    return new RemoteLLMMentor({
      endpoint: settings.endpoint.trim(),
      apiKey: settings.apiKey.trim(),
      model: settings.model.trim(),
    });
  }
  return localMentor;
}