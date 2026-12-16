import { useEffect, useRef, useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import type { InsightQuestion } from '../data/knowledgeCards';
import { sfx } from '../engine/audio';

export interface InsightCheckProps {
  question: InsightQuestion;
  onPass: () => void;
}

const LETTERS = ['A', 'B', 'C'];

/** 3 秒顿悟验证：答错温柔解释可重选，答对清脆和弦并解锁知识卡。 */
export default function InsightCheck({ question, onPass }: InsightCheckProps) {
  const [wrong, setWrong] = useState<number | null>(null);
  const [solved, setSolved] = useState(false);
  const passTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (passTimer.current !== null) window.clearTimeout(passTimer.current);
    },
    [],
  );

  const choose = (i: number): void => {
    if (solved) return;
    if (i === question.correct) {
      setSolved(true);
      setWrong(null);
      sfx.lockIn();
      if (passTimer.current !== null) window.clearTimeout(passTimer.current);
      passTimer.current = window.setTimeout(onPass, 420);
      return;
    }
    setWrong(i);
    sfx.tick();
  };

  return (
    <section className="animate-rise paper-card border-signal-emerald/30 p-4">
      <div className="mb-2 flex items-center gap-2">
        <Sparkles size={15} strokeWidth={1.75} className="text-signal-emerald" />
        <span className="label-micro !text-signal-emerald">3 秒顿悟验证 · AHA CHECK</span>
      </div>
      <p className="text-[14.5px] font-semibold leading-relaxed text-ink-primary">
        {question.prompt}
      </p>
      <div className="mt-3 grid gap-2">
        {question.options.map((opt, i) => {
          const isCorrect = solved && i === question.correct;
          const isWrong = wrong === i;
          return (
            <button
              key={i}
              type="button"
              onClick={() => choose(i)}
              disabled={solved}
              className="flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors duration-150"
              style={{
                borderColor: isCorrect
                  ? 'rgba(52,211,153,0.55)'
                  : isWrong
                    ? 'rgba(245,158,11,0.45)'
                    : 'var(--border-hairline)',
                background: isCorrect
                  ? 'rgba(52,211,153,0.07)'
                  : isWrong
                    ? 'rgba(245,158,11,0.06)'
                    : 'var(--bg-surface)',
              }}
            >
              <span
                className="readout mt-[1px] flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold"
                style={{
                  borderColor: isCorrect ? '#34d399' : 'var(--border-strong)',
                  color: isCorrect ? '#34d399' : 'var(--ink-muted)',
                }}
              >
                {isCorrect ? <Check size={12} strokeWidth={3} /> : LETTERS[i]}
              </span>
              <span className="text-[13px] leading-relaxed text-ink-primary">{opt}</span>
            </button>
          );
        })}
      </div>
      {wrong !== null && !solved ? (
        <p className="animate-fade mt-2.5 rounded-lg bg-subtle px-3 py-2 text-[12.5px] leading-relaxed text-ink-secondary">
          {question.wrongNotes[wrong] || '再看看画布上的现象，答案就藏在你刚才看到的变化里。'}
        </p>
      ) : null}
      {solved ? (
        <p className="animate-fade mt-2.5 text-[12.5px] font-medium text-signal-emerald">
          答对了！正在为你整理这一关的核心知识点…
        </p>
      ) : null}
    </section>
  );
}