import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { hasRedactedSpoiler, resolveSpoilerText } from '../lib/spoiler';

interface SpoilerTextProps {
  safeText: string;
  spoilerText?: string;
  spoilerSafe: boolean;
  className?: string;
  textId?: string;
}

export function SpoilerText({
  safeText,
  spoilerText,
  spoilerSafe,
  className,
  textId,
}: SpoilerTextProps) {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    setRevealed(false);
  }, [spoilerSafe]);

  const redacted = hasRedactedSpoiler(safeText, spoilerText, spoilerSafe);
  const display = resolveSpoilerText(safeText, spoilerText, spoilerSafe, revealed);

  return (
    <span className={className}>
      <span id={textId}>{display}</span>
      {redacted && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setRevealed((prev) => !prev);
          }}
          className="ff10-spoiler-btn ml-2 inline-flex min-h-6 items-center gap-1 rounded px-2 py-0.5 align-middle font-sans text-[11px] font-semibold"
          aria-pressed={revealed}
          aria-label={
            revealed ? `Hide spoiler for ${safeText}` : `Reveal spoiler for ${safeText}`
          }
          title={revealed ? 'Hide story spoiler' : 'Reveal story spoiler for this entry'}
        >
          {revealed ? (
            <EyeOff className="h-3 w-3" aria-hidden="true" />
          ) : (
            <Eye className="h-3 w-3" aria-hidden="true" />
          )}
          <span>{revealed ? 'Hide' : 'Spoiler'}</span>
        </button>
      )}
    </span>
  );
}
