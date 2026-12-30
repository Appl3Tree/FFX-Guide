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
    label: 'Permanent Missable',
    shortLabel: 'Missable',
    hint: 'Locked out forever after its one-time area (Al Bhed Home, Bevelle, Wantz on Mt. Gagazet, Durren before Sin, or single-fight drop) closes.',
    className: 'recovery-permanent-missable',
  },
  'dark-aeon-gated': {
    label: 'Dark Aeon Gate',
    shortLabel: 'Dark Aeon',
    hint: 'Not permanently lost, but returning later in HD Remaster forces you to defeat a superboss (Dark Valefor, Dark Shiva, or Dark Bahamut) blocking the entrance.',
    className: 'recovery-dark-aeon-gated',
  },
  revisitable: {
    label: 'Revisitable',
    shortLabel: 'Revisitable',
    hint: 'Accessible cleanly via the Fahrenheit Airship right up to the final Inside Sin point of no return.',
    className: 'recovery-revisitable',
  },
  automatic: {
    label: 'Story / Automatic',
    shortLabel: 'Automatic',
    hint: 'Awarded automatically through mandatory pilgrimage story progression.',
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
