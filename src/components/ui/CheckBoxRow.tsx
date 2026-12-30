import { cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { SpoilerText } from '../SpoilerText';

export interface CheckBoxRowProps {
  id: string;
  checked: boolean;
  onToggle: () => void;
  label: ReactNode;
  subtitle?: ReactNode;
  badge?: ReactNode;
  monoTag?: string;
  compact?: boolean;
  disabled?: boolean;
  disabledReason?: string;
  className?: string;
}

export function CheckBoxRow({
  id,
  checked,
  onToggle,
  label,
  subtitle,
  badge,
  monoTag,
  compact = false,
  disabled = false,
  disabledReason,
  className = '',
}: CheckBoxRowProps) {
  const labelId = `${id}-label`;
  const isSpoilerLabel = isValidElement(label) && label.type === SpoilerText;
  const renderedLabel = isSpoilerLabel
    ? cloneElement(label as ReactElement<{ textId?: string }>, { textId: labelId })
    : label;

  return (
    <div
      title={disabled ? disabledReason : undefined}
      onClick={(e) => {
        if (disabled) return;
        const target = e.target as HTMLElement | null;
        if (target?.closest('button, a, input, label, select, textarea, summary')) {
          return;
        }
        onToggle();
      }}
      className={`group flex items-start gap-3 rounded-md border transition-colors ${
        disabled ? 'cursor-not-allowed opacity-85' : 'cursor-pointer'
      } ${compact ? 'px-2.5 py-2' : 'px-3 py-2.5'} ${
        checked
          ? 'border-teal-700 bg-teal-500/15 dark:border-cyan-400/55 dark:bg-cyan-500/20'
          : disabled
            ? 'ff10-ponr-card'
            : 'ff10-panel hover:border-sky-900/70 dark:hover:border-cyan-300/75'
      } ${className}`}
    >
      <label
        htmlFor={id}
        className={`relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center ${
          disabled ? 'cursor-not-allowed' : 'cursor-pointer'
        }`}
      >
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={() => {
            if (!disabled) onToggle();
          }}
          aria-labelledby={labelId}
          aria-describedby={
            disabled && disabledReason ? `${id}-disabled-reason` : undefined
          }
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={`flex h-5 w-5 items-center justify-center rounded border-2 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-sky-900 peer-focus-visible:ring-offset-1 dark:peer-focus-visible:ring-cyan-300 ${
            checked
              ? 'border-teal-700 bg-teal-700 text-white dark:border-cyan-400 dark:bg-cyan-400 dark:text-slate-950'
              : disabled
                ? 'border-rose-700 bg-rose-100 dark:border-rose-400 dark:bg-rose-950'
                : 'border-slate-700 bg-white dark:border-sky-200/80 dark:bg-slate-950'
          }`}
        >
          {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
        </span>
      </label>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {monoTag && (
            <span className="rounded bg-sky-950/10 px-1.5 py-0.5 font-mono text-xs font-semibold text-ink-secondary dark:bg-cyan-300/15 dark:text-cyan-200">
              {monoTag}
            </span>
          )}
          <span
            id={isSpoilerLabel ? undefined : labelId}
            className={`text-sm font-semibold leading-snug ${
              checked
                ? 'text-ink-secondary line-through decoration-teal-700/80 dark:text-cyan-200'
                : 'text-ink'
            }`}
          >
            {renderedLabel}
          </span>
          {badge}
        </div>
        {subtitle && (
          <div className="mt-0.5 text-xs leading-relaxed text-ink-secondary dark:text-sky-100/90">
            {subtitle}
          </div>
        )}
        {disabled && disabledReason && (
          <p
            id={`${id}-disabled-reason`}
            className="mt-1 text-xs font-semibold text-ponr"
          >
            {disabledReason}
          </p>
        )}
      </div>
    </div>
  );
}
