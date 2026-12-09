import {
  cloneElement,
  forwardRef,
  isValidElement,
  useId,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { cn, focusRing } from './cn';

export interface FieldProps {
  label: ReactNode;
  /** A single control (TextInput, TextArea, Select or any element accepting id/aria-describedby). */
  children: ReactElement;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  className?: string;
}

export function Field({ label, children, hint, error, required, className }: FieldProps) {
  const autoId = useId();
  const childProps = (isValidElement(children) ? children.props : {}) as { id?: string };
  const id = childProps.id ?? autoId;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-xs font-medium text-zinc-300">
        {label}
        {required && (
          <span className="text-red-400" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {cloneElement(children as ReactElement<Record<string, unknown>>, {
        id,
        'aria-describedby': describedBy,
        'aria-invalid': error ? true : undefined,
        'aria-required': required || undefined,
      })}
      {hint && (
        <p id={hintId} className="text-[11px] text-zinc-400">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-[11px] text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

const control =
  'w-full rounded-lg bg-[#0B0D14] border border-white/[0.1] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 ' +
  'hover:border-white/20 disabled:opacity-50 disabled:cursor-not-allowed aria-[invalid=true]:border-red-400/60 ' +
  '[@media(pointer:coarse)]:min-h-[44px] ' +
  focusRing;

export const TextInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function TextInput({ className, type = 'text', ...rest }, ref) {
    return <input ref={ref} type={type} className={cn(control, className)} {...rest} />;
  }
);

export const TextArea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function TextArea({ className, rows = 3, ...rest }, ref) {
  return (
    <textarea ref={ref} rows={rows} className={cn(control, 'resize-y', className)} {...rest} />
  );
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, ...rest }, ref) {
    return <select ref={ref} className={cn(control, 'pr-8', className)} {...rest} />;
  }
);
