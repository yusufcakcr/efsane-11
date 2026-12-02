import type { ClubKit } from '@/lib/clubColors';
import { numberInk } from '@/lib/clubColors';

interface ShirtBadgeProps {
  number: number;
  kit: ClubKit;
  /** Rendered width in pixels; the height follows the shirt's proportions. */
  size?: number;
  className?: string;
}

/** Generic shirt in club colours with the player's number: our own drawing, not a club kit design. */
export default function ShirtBadge({ number, kit, size = 40, className = '' }: ShirtBadgeProps) {
  return (
    <svg
      viewBox="0 0 60 56"
      width={size}
      height={Math.round((size * 56) / 60)}
      className={className}
      aria-hidden="true"
    >
      <path
        d="M18 4 L8 8 L2 20 L10 24 L12 18 L12 52 L48 52 L48 18 L50 24 L58 20 L52 8 L42 4 Q30 12 18 4 Z"
        fill={kit.primary}
        stroke={kit.secondary}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <rect x="12" y="44" width="36" height="5" fill={kit.secondary} />
      <text
        x="30"
        y="37"
        textAnchor="middle"
        fontFamily="ui-monospace, monospace"
        fontWeight="800"
        fontSize="18"
        fill={numberInk(kit)}
      >
        {number}
      </text>
    </svg>
  );
}

/** Two-colour strip that stands in for a club crest. */
export function ClubBand({ kit, className = '' }: { kit: ClubKit; className?: string }) {
  return (
    <span className={`inline-flex overflow-hidden ${className}`} aria-hidden="true">
      <span className="flex-1" style={{ background: kit.primary }} />
      <span className="flex-1" style={{ background: kit.secondary }} />
    </span>
  );
}
