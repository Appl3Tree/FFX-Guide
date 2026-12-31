import { AlertTriangle, CheckCircle2, ShieldAlert, Sparkles } from 'lucide-react';
import type { RecoveryClass } from '../../types/guide';

export interface RecoveryBadgeProps {
  status: RecoveryClass;
  compact?: boolean;
}

const RECOVERY_CONFIG: Record<
  RecoveryClass,
  { label: string; shortLabel: string; hint: string; className: string }
> = {
  'permanent-missable': {
    label: 'Permanently Missable',
    shortLabel: 'Missable',
    hint: 'You can’t get this on the same save once you pass its cutoff.',
    className: 'recovery-permanent-missable',
  },
  'dark-aeon-gated': {
    label: 'Harder to Get Later',
    shortLabel: 'Get It Now',
    hint: 'You can return later, but it may be much harder to reach.',
    className: 'recovery-dark-aeon-gated',
  },
  revisitable: {
    label: 'Revisitable',
    shortLabel: 'Revisitable',
    hint: 'You can come back for this later.',
    className: 'recovery-revisitable',
  },
  automatic: {
    label: 'Part of the Story',
    shortLabel: 'Automatic',
    hint: 'You get this by playing through the story.',
    className: 'recovery-automatic',
  },
};

export function RecoveryBadge({ status, compact = false }: RecoveryBadgeProps) {
  const cfg = RECOVERY_CONFIG[status];
  return (
    <span className={`ff10-pill ${cfg.className}`} title={cfg.hint}>
      {status === 'permanent-missable' && (
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {status === 'dark-aeon-gated' && (
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {status === 'revisitable' && (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {status === 'automatic' && (
        <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{compact ? cfg.shortLabel : cfg.label}</span>
    </span>
  );
}
