import { Lightbulb } from 'lucide-react';

export interface SocraticHintProps {
  level: number;
  onReveal: () => void;
}

/** 只放触发按钮，展开内容由 SocraticHintPanel 全宽渲染，绝不挤压按钮栏。 */
export default function SocraticHint({ level, onReveal }: SocraticHintProps) {
  return (
    <button
      type="button"
      className="btn btn-quiet !px-3 !py-2 !text-[12.5px]"
      onClick={onReveal}
      disabled={level >= 2}
      title={level >= 2 ? '两条启发线索都已展开' : '展开下一条启发线索'}
    >
      <Lightbulb size={14} strokeWidth={1.75} className="text-signal-amber" />
      启发线索 {Math.min(level, 2)}/2
    </button>
  );
}

export interface SocraticHintPanelProps {
  hints: [string, string];
  level: number;
}

export function SocraticHintPanel({ hints, level }: SocraticHintPanelProps) {
  if (level <= 0) return null;
  return (
    <div className="animate-rise mt-2 space-y-1.5">
      {hints.slice(0, Math.min(level, 2)).map((h, i) => (
        <p
          key={i}
          className="rounded-xl border border-signal-amber/25 bg-signal-amber/6 px-3 py-2 text-[12.5px] leading-relaxed text-ink-secondary"
        >
          <span className="readout mr-1.5 text-[10.5px] text-signal-amber">线索 {i + 1}</span>
          {h}
        </p>
      ))}
    </div>
  );
}
