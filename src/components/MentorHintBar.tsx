import { ArrowRight } from 'lucide-react';
import { Portrait } from '../data/portraits';
import { PERSONAS } from '../mentors/personas';
import type { MentorId } from '../types/mentor';

export interface MentorHintBarProps {
  mentorId: MentorId;
  message: string;
  onAsk: () => void;
}

/** 底部轻巧大师启发条：48px 真肖像 + 1 句温和启发 + 追问入口。 */
export default function MentorHintBar({ mentorId, message, onAsk }: MentorHintBarProps) {
  const persona = PERSONAS[mentorId];
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-hairline bg-subtle px-3 py-2.5">
      <Portrait id={mentorId} size={48} className="shrink-0" />
      <p className="min-w-0 flex-1 text-[12.5px] leading-relaxed text-ink-secondary">
        <span className="mr-1.5 font-semibold text-ink-primary">{persona.nameZh}：</span>
        {message}
      </p>
      <button
        type="button"
        className="btn btn-quiet shrink-0 !px-2.5 !py-1.5 !text-[12px]"
        onClick={onAsk}
      >
        向大师追问
        <ArrowRight size={13} strokeWidth={1.75} />
      </button>
    </div>
  );
}