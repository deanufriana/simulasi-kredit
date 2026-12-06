import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

interface RangeSliderProps {
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
  ariaLabel: string;
  minLabel?: string;
  maxLabel?: string;
  className?: string;
}

export function RangeSlider({
  min,
  max,
  step,
  value,
  onChange,
  ariaLabel,
  minLabel,
  maxLabel,
  className,
}: RangeSliderProps) {
  const clamped = Math.min(max, Math.max(min, value));
  const progress = max > min ? ((clamped - min) / (max - min)) * 100 : 0;

  return (
    <div className={cn("space-y-0.5", className)}>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={clamped}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={ariaLabel}
        className="fintech-range"
        style={{ "--range-progress": `${progress}%` } as CSSProperties}
      />
      {(minLabel || maxLabel) && (
        <div className="flex justify-between text-[11px] text-muted-foreground tabular-nums select-none">
          <span>{minLabel}</span>
          <span>{maxLabel}</span>
        </div>
      )}
    </div>
  );
}
