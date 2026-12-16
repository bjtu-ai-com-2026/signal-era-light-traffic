import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import type { ChapterMeta } from '../data/chapters';

export interface WorkbenchStep {
  id: string;
  label: string;
  done: boolean;
}

export interface StudyWorkbenchProps {
  chapter: ChapterMeta;
  steps: WorkbenchStep[];
  activeStep: string;
  onStep: (id: string) => void;
  title: string;
  challenge: string;
  stage: ReactNode;
  controls: ReactNode;
  hintPanel?: ReactNode;
  insight?: ReactNode;
  hintBar: ReactNode;
}

/** 单舞台聚焦工作台：绝无常驻聊天栏，画布拥有完整视野。 */
export default function StudyWorkbench({
  chapter,
  steps,
  activeStep,
  onStep,
  title,
  challenge,
  stage,
  controls,
  hintPanel,
  insight,
  hintBar,
}: StudyWorkbenchProps) {
  return (
    <div className="mx-auto max-w-stage px-4 py-3">
      <nav className="flex flex-wrap items-center gap-1.5" aria-label="本关步进">
        {steps.map((s, i) => {
          const active = s.id === activeStep;
          return (
            <span key={s.id} className="flex items-center gap-1.5">
              {i > 0 ? <span className="h-px w-3 bg-strongline" /> : null}
              <button
                type="button"
                onClick={() => onStep(s.id)}
                className={`flex items-center gap-1 rounded-full border px-3 py-1 text-[12px] font-medium transition-colors duration-150 ${
                  active
                    ? 'border-signal-blue bg-signal-blue/8 text-signal-blue'
                    : s.done
                      ? 'border-signal-emerald/40 bg-signal-emerald/6 text-signal-emerald'
                      : 'border-hairline bg-surface text-ink-secondary hover:border-strongline'
                }`}
              >
                {s.done && !active ? <Check size={11} strokeWidth={3} /> : null}
                {s.label}
              </button>
            </span>
          );
        })}
        <span className="readout ml-auto hidden text-[10.5px] text-ink-muted sm:inline">
          CH.{String(chapter.index).padStart(2, '0')} · {chapter.titleEn}
        </span>
      </nav>

      <h1 className="mt-2 text-[19px] font-bold leading-tight tracking-tight text-ink-primary sm:text-[22px]">
        {title}
      </h1>

      <div className="mt-2 rounded-xl border-l-[3px] border-signal-blue bg-signal-blue/8 py-2 pl-3.5 pr-3">
        <p className="text-[13.5px] font-semibold leading-snug text-ink-primary sm:text-[15px]">
          {challenge}
        </p>
      </div>

      <div className="paper-card mt-2 p-2.5 sm:p-3">{stage}</div>

      {insight ? <div className="mt-2">{insight}</div> : null}

      <div className="mt-2">{controls}</div>

      {hintPanel}

      <div className="mt-2">{hintBar}</div>
    </div>
  );
}