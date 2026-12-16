import type { MentorId } from '../types/mentor';
import { PERSONAS } from '../mentors/personas';

export interface PortraitProps {
  size?: number;
  className?: string;
}

/** 历史校准插画肖像镶嵌暖金金属细环，如贝尔实验室古董纪念勋章（绝不压暗）。 */
export function Portrait({
  id,
  size = 92,
  className = '',
}: PortraitProps & { id: MentorId }) {
  const persona = PERSONAS[id];
  return (
    <img
      src={`./portraits/${id}.jpg`}
      alt={`${persona.nameZh}（${persona.nameEn}）插画肖像`}
      width={size}
      height={size}
      decoding="async"
      className={`medallion-ring rounded-full object-cover object-top ring-2 ring-amber-400/40 ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

export function PortraitName({ id }: { id: MentorId }) {
  const persona = PERSONAS[id];
  return (
    <>
      <span className="font-semibold text-ink-primary">{persona.nameZh}</span>
      <span className="readout ml-1.5 text-[11px] text-ink-muted">{persona.nameEn}</span>
    </>
  );
}