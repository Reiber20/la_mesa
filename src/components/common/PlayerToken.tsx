import { Crown } from 'lucide-react';
import type { PlayerTokenShape } from '../../types/models';

interface PlayerTokenProps {
  color: string;
  shape?: PlayerTokenShape;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PlayerTokenProps['size']>, string> = {
  xs: 'h-4 w-4',
  sm: 'h-6 w-6',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
};

export function PlayerToken({
  color,
  shape = 'meeple',
  size = 'md',
  className = '',
}: PlayerTokenProps) {
  const stroke = '#24211E';

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${SIZE_CLASSES[size]} ${className}`}
    >
      {shape === 'meeple' && (
        <path
          d="M18 4.5C15.5 4.5 13.7 6.3 13.7 8.7C13.7 10 14.3 11.1 15.2 11.9L7.5 14.6C6.1 15.1 5.4 16.5 5.9 17.8C6.3 18.9 7.5 19.5 8.7 19.3L12.6 18.5L10.3 28.4C10 29.8 11 31 12.4 31H15.2L17.3 23.2C17.5 22.5 18.5 22.5 18.7 23.2L20.8 31H23.6C25 31 26 29.8 25.7 28.4L23.4 18.5L27.3 19.3C28.5 19.5 29.7 18.9 30.1 17.8C30.6 16.5 29.9 15.1 28.5 14.6L20.8 11.9C21.7 11.1 22.3 10 22.3 8.7C22.3 6.3 20.5 4.5 18 4.5Z"
          fill={color}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}

      {shape === 'pawn' && (
        <g>
          <circle
            cx="18"
            cy="10"
            r="5.2"
            fill={color}
            stroke={stroke}
            strokeWidth="2.2"
          />
          <path
            d="M13 16.5H23L21.5 20.5L26 27.5C26.7 28.7 25.9 30.5 24.4 30.5H11.6C10.1 30.5 9.3 28.7 10 27.5L14.5 20.5L13 16.5Z"
            fill={color}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </g>
      )}

      {shape === 'die' && (
        <g>
          <rect
            x="5.5"
            y="5.5"
            width="25"
            height="25"
            rx="5.5"
            fill={color}
            stroke={stroke}
            strokeWidth="2.2"
          />
          <circle cx="12.5" cy="12.5" r="2.1" fill="#FFFDF9" stroke={stroke} strokeWidth="1.2" />
          <circle cx="23.5" cy="12.5" r="2.1" fill="#FFFDF9" stroke={stroke} strokeWidth="1.2" />
          <circle cx="18" cy="18" r="2.1" fill="#FFFDF9" stroke={stroke} strokeWidth="1.2" />
          <circle cx="12.5" cy="23.5" r="2.1" fill="#FFFDF9" stroke={stroke} strokeWidth="1.2" />
          <circle cx="23.5" cy="23.5" r="2.1" fill="#FFFDF9" stroke={stroke} strokeWidth="1.2" />
        </g>
      )}

      {shape === 'shield' && (
        <path
          d="M18 4.5L29 8.5V17.4C29 24.2 24.3 29.1 18 31.5C11.7 29.1 7 24.2 7 17.4V8.5L18 4.5Z"
          fill={color}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}

      {shape === 'star' && (
        <path
          d="M18 4.2L21.9 12.2L30.7 13.5L24.3 19.7L25.8 28.5L18 24.3L10.2 28.5L11.7 19.7L5.3 13.5L14.1 12.2L18 4.2Z"
          fill={color}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}

      {shape === 'crown' && (
        <path
          d="M5.5 11.5L11.8 18.2L18 9L24.2 18.2L30.5 11.5L28 28.5H8L5.5 11.5Z"
          fill={color}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function LeaderCrownBadge({ label = 'Líder' }: { label?: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md border-2 border-[var(--border-tile)] bg-[var(--accent-ochre)] px-2 py-0.5 text-[11px] font-extrabold text-[var(--accent-ochre-ink)] shadow-[0_2px_0_var(--shadow-tile)]"
      title={label}
    >
      <Crown className="h-3.5 w-3.5" strokeWidth={2.25} />
      {label}
    </span>
  );
}
