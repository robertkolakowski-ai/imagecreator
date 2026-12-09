import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn, focusRing } from './cn';

export interface SliderProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'value' | 'onChange'
> {
  label: ReactNode;
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Visible readout; defaults to the raw value. */
  formatValue?: (value: number) => string;
  /** Spoken value for screen readers (aria-valuetext); defaults to the formatted readout. */
  valueText?: string;
}

const track = [
  'w-full h-[5px] rounded-full bg-white/10 appearance-none cursor-pointer',
  'disabled:opacity-50 disabled:cursor-not-allowed',
  '[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-[14px] [&::-webkit-slider-thumb]:h-[14px]',
  '[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-slate-50',
  '[&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-solid [&::-webkit-slider-thumb]:border-indigo-500',
  '[&::-webkit-slider-thumb]:shadow-[0_2px_8px_rgba(0,0,0,0.6)] hover:[&::-webkit-slider-thumb]:scale-110',
  '[&::-moz-range-thumb]:w-[14px] [&::-moz-range-thumb]:h-[14px] [&::-moz-range-thumb]:rounded-full',
  '[&::-moz-range-thumb]:bg-slate-50 [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-solid [&::-moz-range-thumb]:border-indigo-500',
  '[@media(pointer:coarse)]:h-2 [@media(pointer:coarse)]:my-3',
].join(' ');

export const Slider = forwardRef<HTMLInputElement, SliderProps>(function Slider(
  {
    label,
    value,
    onValueChange,
    min = 0,
    max = 100,
    step = 1,
    formatValue,
    valueText,
    id,
    className,
    ...rest
  },
  ref
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const readout = formatValue ? formatValue(value) : String(value);
  return (
    <div className={cn('w-full', className)}>
      <div className="flex items-baseline justify-between gap-2 mb-1.5">
        <label htmlFor={inputId} className="text-xs font-medium text-zinc-300">
          {label}
        </label>
        <output htmlFor={inputId} className="text-[11px] font-mono tabular-nums text-zinc-300">
          {readout}
        </output>
      </div>
      <input
        ref={ref}
        id={inputId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={valueText ?? readout}
        onChange={(e) => onValueChange(Number(e.target.value))}
        className={cn(track, focusRing)}
        {...rest}
      />
    </div>
  );
});
