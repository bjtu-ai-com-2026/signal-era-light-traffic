import { useId } from 'react';
import { sfx } from '../engine/audio';

export interface ControlSliderProps {
  label: string;
  sublabel?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  decimals?: number;
  disabled?: boolean;
  /** alert = 超出预算红线，读数标珊瑚红 */
  tone?: 'default' | 'alert';
  format?: (value: number) => string;
  onChange: (value: number) => void;
}

const THUMB = 18;

/** 清爽现代浅色滑块：无任何答案剧透区间。 */
export default function ControlSlider({
  label,
  sublabel,
  value,
  min,
  max,
  step = 1,
  unit = '',
  decimals = 0,
  disabled = false,
  tone = 'default',
  format,
  onChange,
}: ControlSliderProps) {
  const id = useId();
  const span = max - min || 1;
  const pct = Math.min(1, Math.max(0, (value - min) / span));
  const readout = format ? format(value) : value.toFixed(decimals);

  return (
    <div className={`min-w-0 ${disabled ? 'opacity-45' : ''}`}>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="truncate text-[12.5px] font-medium text-ink-secondary">
          {label}
          {sublabel ? (
            <span className="readout ml-1.5 text-[10px] text-ink-muted">{sublabel}</span>
          ) : null}
        </label>
        <span
          className={`readout shrink-0 text-right text-[13px] font-semibold ${
            tone === 'alert' ? 'text-signal-crimson' : 'text-ink-primary'
          } ${unit ? 'min-w-[74px]' : 'min-w-[42px]'}`}
        >
          {readout}
          {unit ? <span className="ml-0.5 text-[10.5px] text-ink-muted">{unit}</span> : null}
        </span>
      </div>

      <div className="relative h-6">
        <div className="slider-groove">
          <div
            className="h-full rounded-full bg-signal-blue transition-[width] duration-75"
            style={{ width: `calc(${pct} * (100% - ${THUMB}px) + ${THUMB / 2}px)` }}
          />
        </div>
        <input
          id={id}
          type="range"
          className="light-slider relative"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          aria-label={label}
          aria-valuetext={`${readout}${unit}`}
          onChange={(e) => {
            onChange(Number(e.target.value));
            sfx.tick();
          }}
        />
      </div>
    </div>
  );
}