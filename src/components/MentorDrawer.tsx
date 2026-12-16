import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Cpu, Info, MessageCircleQuestion, Quote, RotateCcw, X } from 'lucide-react';
import { briefFor, type ActKey } from '../data/actAsks';
import { Portrait } from '../data/portraits';
import { PERSONAS } from '../mentors/personas';
import { useGame } from '../state/GameProvider';
import type { MentorId } from '../types/mentor';
import SegmentedControl from './SegmentedControl';

export interface MentorDrawerProps {
  open: boolean;
  onClose: () => void;
  mentorId: MentorId;
  act: ActKey;
}

interface Bubble {
  id: string;
  role: 'mentor' | 'user';
  text: string;
}

export default function MentorDrawer({ open, onClose, mentorId, act }: MentorDrawerProps) {
  const persona = PERSONAS[mentorId];
  const { resetProgress } = useGame();
  const [confirmReset, setConfirmReset] = useState(false);
  const brief = useMemo(() => briefFor(mentorId, act), [mentorId, act]);
  const [tab, setTab] = useState<'ask' | 'profile' | 'engine'>('ask');
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // 大师 × 小关 任一变化，立刻换成当前幕专属开场白，绝不残留上一章文字
  useEffect(() => {
    setBubbles([{ id: `open-${mentorId}-${act}`, role: 'mentor', text: brief.opening }]);
  }, [mentorId, act, brief.opening]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [bubbles, tab]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="关闭大师抽屉"
        className="absolute inset-0 bg-[rgba(3,7,18,0.66)]"
        onClick={onClose}
      />
      <aside className="animate-rise relative flex h-full w-[min(420px,100vw)] flex-col border-l border-hairline bg-surface">
        <header className="flex items-center gap-3 border-b border-hairline px-4 py-3">
          <Portrait id={mentorId} size={44} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] font-bold text-ink-primary">{persona.nameZh}</div>
            <div className="readout truncate text-[10.5px] text-ink-muted">{persona.nameEn}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="rounded-md p-1.5 text-ink-muted transition-colors hover:text-ink-primary"
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        </header>

        <div className="border-b border-hairline px-4 py-2.5">
          <SegmentedControl
            ariaLabel="抽屉分页"
            options={[
              { value: 'ask', label: '本关问答' },
              { value: 'profile', label: '大师档案' },
              { value: 'engine', label: 'AI 引擎' },
            ]}
            value={tab}
            onChange={setTab}
          />
        </div>

        {tab === 'ask' ? (
          <>
            <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {bubbles.map((b) =>
                b.role === 'user' ? (
                  <div key={b.id} className="flex justify-end">
                    <p className="max-w-[88%] rounded-2xl rounded-br-sm bg-signal-blue/10 px-3 py-2 text-[12.5px] leading-relaxed text-ink-primary">
                      {b.text}
                    </p>
                  </div>
                ) : (
                  <p
                    key={b.id}
                    className="border-l-2 border-signal-indigo/45 pl-3 text-[13px] leading-[1.85] text-ink-primary"
                  >
                    {b.text}
                  </p>
                ),
              )}
            </div>

            <div className="border-t border-hairline px-4 py-3">
              <p className="mb-2 flex items-start gap-1.5 rounded-lg border border-hairline bg-subtle px-2.5 py-1.5 text-[11px] leading-relaxed text-ink-secondary">
                <Info size={12} strokeWidth={1.75} className="mt-0.5 shrink-0 text-signal-blue" />
                当前为离线百科模式 · 点击下方本关专属问题与大师交流（自由深聊待 AI 引擎开放）
              </p>
              <div className="flex flex-col gap-1.5">
                {brief.asks.map((ask) => (
                  <button
                    key={ask.id}
                    type="button"
                    className="chip !justify-start !rounded-xl !py-2 text-left"
                    onClick={() =>
                      setBubbles((prev) => [
                        ...prev,
                        { id: `${ask.id}-q-${prev.length}`, role: 'user', text: ask.question },
                        { id: `${ask.id}-a-${prev.length}`, role: 'mentor', text: ask.answer },
                      ])
                    }
                  >
                    <MessageCircleQuestion
                      size={12}
                      strokeWidth={1.75}
                      className="shrink-0 opacity-60"
                    />
                    <span className="min-w-0 flex-1">{ask.question}</span>
                  </button>
                ))}
              </div>
              <div className="mt-3 border-t border-hairline pt-2.5">
                {confirmReset ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="btn flex-1 !border-signal-crimson/45 !text-signal-crimson !text-[12px]"
                      onClick={() => {
                        resetProgress();
                        setConfirmReset(false);
                      }}
                    >
                      确认重置
                    </button>
                    <button
                      type="button"
                      className="btn !text-[12px]"
                      onClick={() => setConfirmReset(false)}
                    >
                      取消
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn btn-quiet w-full !text-[12px]"
                    onClick={() => setConfirmReset(true)}
                  >
                    <RotateCcw size={13} strokeWidth={1.75} />
                    重置进度
                  </button>
                )}
                {confirmReset ? (
                  <p className="mt-1.5 text-[11px] leading-relaxed text-ink-muted">
                    确认清空已收集的知识卡、通关进度与彩蛋？
                  </p>
                ) : null}
              </div>
            </div>
          </>
        ) : tab === 'profile' ? (
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
            <div className="flex items-center gap-3">
              <Portrait id={mentorId} size={72} />
              <div className="min-w-0">
                <div className="text-[15px] font-bold text-ink-primary">{persona.nameZh}</div>
                <div className="readout text-[11px] text-ink-muted">
                  {persona.nameEn} · {persona.years}
                </div>
                <div className="mt-0.5 text-[11.5px] leading-snug text-ink-secondary">
                  {persona.title}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1">
              {persona.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-hairline bg-subtle px-2 py-0.5 text-[10.5px] text-ink-secondary"
                >
                  {t}
                </span>
              ))}
            </div>

            <div>
              <div className="label-micro mb-1">生平与主要成就</div>
              <p className="text-[12.5px] leading-[1.85] text-ink-secondary">{persona.beyond.life}</p>
            </div>

            <div>
              <div className="label-micro mb-1 flex items-center gap-1.5">
                <BookOpen size={12} strokeWidth={1.75} />
                真实趣闻与风格
              </div>
              <ul className="space-y-1.5">
                {persona.anecdotes.map((a) => (
                  <li key={a} className="flex gap-2 text-[12px] leading-relaxed text-ink-secondary">
                    <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-signal-amber" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="label-micro mb-1">代表著作</div>
              <ul className="space-y-1">
                {persona.beyond.works.map((w) => (
                  <li key={w} className="text-[11.5px] leading-relaxed text-ink-secondary">
                    · {w}
                  </li>
                ))}
              </ul>
            </div>

            <blockquote className="rounded-r-lg border-l-2 border-signal-indigo bg-signal-indigo/6 py-2 pl-3 pr-2">
              <Quote size={12} strokeWidth={1.75} className="mb-1 text-signal-indigo/70" />
              <p className="text-[12.5px] italic leading-[1.8] text-ink-primary">
                {persona.beyond.quote}
              </p>
              <footer className="mt-1 text-[10.5px] leading-snug text-ink-muted">
                — {persona.beyond.quoteSource}
                {persona.beyond.quoteKind === 'editorial' ? '（教学提炼，非本人原话）' : '（可溯源原句）'}
              </footer>
            </blockquote>
          </div>
        ) : (
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
            <div className="rounded-xl border border-hairline bg-canvas px-3 py-3">
              <div className="label-micro mb-1.5 flex items-center gap-1.5">
                <Cpu size={12} strokeWidth={1.75} />
                实时 AI 自由互动 · 后续开放
              </div>
              <p className="text-[12.5px] leading-[1.85] text-ink-secondary">
                当前版本的大师问答全部由本地整理提供，不需要联网、不需要任何密钥，打开就能用。
                每一关都配有专属问题，足够把本关知识点问透。
              </p>
              <p className="mt-2 text-[12.5px] leading-[1.85] text-ink-secondary">
                后续会开放实时 AI 自由深聊，让你像和真人聊天一样追问任何细节。
              </p>
            </div>
            <p className="text-[11.5px] leading-relaxed text-ink-muted">
              现在先用「本关问答」把眼前的现象弄明白，用「大师档案」认识这些真实的人。
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}