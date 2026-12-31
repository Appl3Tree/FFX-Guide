import { AlertTriangle, CheckCircle2, ChevronDown, ShieldAlert } from 'lucide-react';
import { resolveSpoilerText } from '../../lib/spoiler';
import type { GateEvaluation, PlaystyleMode, StepPonrGate } from '../../types/guide';
import { SpoilerText } from '../SpoilerText';
import { CheckBoxRow } from './CheckBoxRow';
import { RecoveryBadge } from './RecoveryBadge';

export interface PreCutoffGateCardProps {
  gate: StepPonrGate;
  playstyle: PlaystyleMode;
  checked: Record<string, boolean>;
  spoilerSafe?: boolean;
  evaluation?: GateEvaluation;
  resolveLabel?: (id: string, spoilerSafe: boolean) => string;
  onToggleChecked: (id: string) => void;
}

function evaluateGateDefault(
  gate: StepPonrGate,
  checked: Record<string, boolean>,
): GateEvaluation {
  const remainingIds: string[] = [];
  const completedIds: string[] = [];
  for (const id of gate.requiredCheckIds) {
    if (checked[id]) {
      completedIds.push(id);
    } else {
      remainingIds.push(id);
    }
  }
  return {
    gateId: gate.id,
    remainingIds,
    completedIds,
    totalScoped: gate.requiredCheckIds.length,
    isSafe: remainingIds.length === 0,
  };
}

export function PreCutoffGateCard({
  gate,
  checked,
  spoilerSafe = true,
  evaluation,
  resolveLabel,
  onToggleChecked,
}: PreCutoffGateCardProps) {
  const resolvedEval = evaluation ?? evaluateGateDefault(gate, checked);
  const { remainingIds, completedIds, isSafe } = resolvedEval;
  const totalScoped = remainingIds.length + completedIds.length;
  const safeToAdvance = isSafe && remainingIds.length === 0;
  const labelFor = (id: string) =>
    resolveLabel ? resolveLabel(id, spoilerSafe) : id.replace(/[-_]+/g, ' ');

  const shellClass = safeToAdvance
    ? 'ff10-gate-safe'
    : gate.isPermanentPonr
      ? 'ff10-ponr-card ff10-gate-ponr'
      : 'ff10-gate-pending';

  const accessibleGateTitle = resolveSpoilerText(
    gate.title,
    gate.spoilerTitle,
    spoilerSafe,
    false,
  );

  return (
    <section
      aria-label={`Before you advance gate: ${accessibleGateTitle}`}
      className={`rounded-lg p-3.5 transition-colors ${shellClass}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {safeToAdvance ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-2.5 py-0.5 text-xs font-bold text-white dark:bg-cyan-400 dark:text-slate-950">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Safe to Advance · 0 Remaining</span>
              </span>
            ) : gate.isPermanentPonr ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#be123c] px-2.5 py-0.5 text-xs font-bold text-white">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Point of No Return · {remainingIds.length} Remaining</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-800 px-2.5 py-0.5 text-xs font-bold text-white dark:bg-amber-300 dark:text-slate-950">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Before You Advance · {remainingIds.length} Remaining</span>
              </span>
            )}
            <RecoveryBadge status={gate.recovery} compact />
          </div>
          <h4 className="font-display text-base font-bold text-ink">
            <SpoilerText
              safeText={gate.title}
              spoilerText={gate.spoilerTitle}
              spoilerSafe={spoilerSafe}
            />
          </h4>
          <p className="text-xs leading-relaxed text-ink-secondary">
            <SpoilerText
              safeText={gate.warning}
              spoilerText={gate.spoilerWarning}
              spoilerSafe={spoilerSafe}
            />
          </p>
        </div>

        <div className="font-mono text-xs font-bold text-ink-secondary dark:text-cyan-200">
          {completedIds.length} / {totalScoped} cleared
        </div>
      </div>

      {remainingIds.length > 0 && (
        <div className="mt-3 space-y-1.5">
          {remainingIds.map((checkId) => (
            <CheckBoxRow
              key={checkId}
              id={`gate-${gate.id}-${checkId}`}
              checked={false}
              onToggle={() => onToggleChecked(checkId)}
              label={labelFor(checkId)}
              compact
            />
          ))}
        </div>
      )}

      {completedIds.length > 0 && (
        <details className="ff10-details mt-3">
          <summary>
            <span>Completed Gate Checks ({completedIds.length}) — click to review or undo</span>
            <ChevronDown className="ff10-details-chevron h-4 w-4 shrink-0" aria-hidden="true" />
          </summary>
          <div className="space-y-1.5 p-2.5">
            {completedIds.map((checkId) => (
              <CheckBoxRow
                key={checkId}
                id={`gate-done-${gate.id}-${checkId}`}
                checked={true}
                onToggle={() => onToggleChecked(checkId)}
                label={labelFor(checkId)}
                compact
              />
            ))}
          </div>
        </details>
      )}
    </section>
  );
}
