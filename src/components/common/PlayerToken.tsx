import { Crown } from 'lucide-react';
import { PLAYER_TOKEN_SHAPES, type PlayerTokenShape } from '../../types/models';

interface PlayerTokenProps {
  color: string;
  shape?: PlayerTokenShape | string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  isLeader?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PlayerTokenProps['size']>, string> = {
  xs: 'h-4.5 w-4.5',
  sm: 'h-6 w-6',
  md: 'h-8 w-8',
  lg: 'h-11 w-11',
  xl: 'h-14 w-14',
};

const VALID_SHAPES = new Set<string>(PLAYER_TOKEN_SHAPES.map((s) => s.id));

function normalizeShape(shape?: string): PlayerTokenShape {
  if (shape === 'dragon') return 'cat';
  if (shape && VALID_SHAPES.has(shape)) {
    return shape as PlayerTokenShape;
  }
  if (shape === 'star') return 'crown';
  return 'meeple';
}

export function PlayerToken({
  color,
  shape = 'meeple',
  size = 'md',
  isLeader = false,
  className = '',
}: PlayerTokenProps) {
  const stroke = '#2B221B';
  const innerCream = '#F1EAD9';
  const safeShape = normalizeShape(shape);

  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center ${className}`}>
      {isLeader && (
        <svg
          viewBox="0 0 26 16"
          aria-hidden="true"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 drop-shadow-[0_1px_1px_rgba(43,34,27,0.35)] ${
            size === 'xs'
              ? '-top-2 h-2.5 w-3.5'
              : size === 'sm'
                ? '-top-2.5 h-3 w-4'
                : size === 'lg'
                  ? '-top-3.5 h-4 w-5.5'
                  : size === 'xl'
                    ? '-top-4 h-4.5 w-6.5'
                    : '-top-3 h-3.5 w-4.5'
          }`}
        >
          <path
            d="M3 13.5L4.5 5L9.2 8.8L13 2.5L16.8 8.8L21.5 5L23 13.5H3Z"
            fill="#D98A28"
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="13" cy="2.5" r="1.2" fill="#D98A28" stroke={stroke} strokeWidth="1.1" />
        </svg>
      )}

      <svg
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${SIZE_CLASSES[size]}`}
      >
        {/* 1. Meeple */}
        {safeShape === 'meeple' && (
          <path
            d="M18 4.8C15.5 4.8 13.6 6.6 13.6 8.9C13.6 10.2 14.3 11.4 15.2 12.2L7.5 14.8C6.2 15.3 5.5 16.7 6 17.9C6.4 19 7.5 19.6 8.7 19.4L12.6 18.6L10.3 28.4C10 29.8 11 31 12.4 31H15.2L17.3 23.4C17.5 22.7 18.5 22.7 18.7 23.4L20.8 31H23.6C25 31 26 29.8 25.7 28.4L23.4 18.6L27.3 19.4C28.5 19.6 29.6 19 30 17.9C30.5 16.7 29.8 15.3 28.5 14.8L20.8 12.2C21.7 11.4 22.4 10.2 22.4 8.9C22.4 6.6 20.5 4.8 18 4.8Z"
            fill={color}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        )}

        {/* 2. Yelmo */}
        {safeShape === 'helmet' && (
          <g>
            <path
              d="M9 17C9 10.5 13 6 18 6C23 6 27 10.5 27 17V27.5L21.2 30.8H14.8L9 27.5V17Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M18 4.5V28.5M10.8 17.5H25.2"
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M12.2 20.8H15.6M20.4 20.8H23.8"
              stroke={innerCream}
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* 3. Espada */}
        {safeShape === 'sword' && (
          <g transform="rotate(38 18 18)">
            <path
              d="M18 3.2L20.8 8.5V22.5H15.2V8.5L18 3.2Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <path
              d="M11 22.5H25V25.2H19.8V30.2L18 32L16.2 30.2V25.2H11V22.5Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <line x1="18" y1="8.2" x2="18" y2="22" stroke={stroke} strokeWidth="1.4" />
          </g>
        )}

        {/* 4. Escudo */}
        {safeShape === 'shield' && (
          <g>
            <path
              d="M18 4.6L28.8 8.6V17.4C28.8 24.2 24.1 29.1 18 31.4C11.9 29.1 7.2 24.2 7.2 17.4V8.6L18 4.6Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M18 8L25.4 10.8V17.4C25.4 22.3 22.1 26 18 27.8C13.9 26 10.6 22.3 10.6 17.4V10.8L18 8Z"
              stroke={stroke}
              strokeWidth="1.35"
              strokeOpacity="0.55"
            />
          </g>
        )}

        {/* 5. Corona */}
        {safeShape === 'crown' && (
          <g>
            <path
              d="M5.5 12L11.5 18.2L18 8.5L24.5 18.2L30.5 12L28 28.5H8L5.5 12Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <line x1="8.5" y1="24.6" x2="27.5" y2="24.6" stroke={stroke} strokeWidth="1.5" />
            <circle cx="5.5" cy="11.5" r="1.4" fill={color} stroke={stroke} strokeWidth="1.3" />
            <circle cx="18" cy="8" r="1.5" fill={color} stroke={stroke} strokeWidth="1.3" />
            <circle cx="30.5" cy="11.5" r="1.4" fill={color} stroke={stroke} strokeWidth="1.3" />
          </g>
        )}

        {/* 6. Mago */}
        {safeShape === 'wizard' && (
          <g>
            <path
              d="M19.8 5.2C18.5 9.2 14.5 14 11.2 24.8H24.8C23.4 18.8 22.4 14.5 23.2 10.5L26 7.8L19.8 5.2Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <ellipse
              cx="18"
              cy="26.4"
              rx="12.5"
              ry="3.6"
              fill={color}
              stroke={stroke}
              strokeWidth="1.8"
            />
            <rect
              x="12.2"
              y="21.5"
              width="11.6"
              height="3"
              rx="1"
              fill={innerCream}
              stroke={stroke}
              strokeWidth="1.3"
            />
          </g>
        )}

        {/* 7. Torre */}
        {safeShape === 'tower' && (
          <g>
            <path
              d="M9.5 7.5H13.3V10.8H16.2V7.5H19.8V10.8H22.7V7.5H26.5V14.2L24.2 16.5V29.8H11.8V16.5L9.5 14.2V7.5Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M15.4 29.8V23.4C15.4 22 16.6 20.8 18 20.8C19.4 20.8 20.6 22 20.6 23.4V29.8H15.4Z"
              fill={innerCream}
              stroke={stroke}
              strokeWidth="1.5"
            />
          </g>
        )}

        {/* 8. Gato (cabeza) */}
        {safeShape === 'cat' && (
          <g>
            <path
              d="M9 7.2L14 11.4C15.2 11 16.6 10.8 18 10.8C19.4 10.8 20.8 11 22 11.4L27 7.2L28.6 15.8C30 22.5 25.5 29.4 18 29.4C10.5 29.4 6 22.5 7.4 15.8L9 7.2Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <circle cx="13.8" cy="18.6" r="2.1" fill={innerCream} stroke={stroke} strokeWidth="1.3" />
            <circle cx="22.2" cy="18.6" r="2.1" fill={innerCream} stroke={stroke} strokeWidth="1.3" />
            <circle cx="13.8" cy="18.6" r="0.85" fill={stroke} />
            <circle cx="22.2" cy="18.6" r="0.85" fill={stroke} />
            <path d="M16.5 22H19.5L18 24Z" fill={stroke} stroke={stroke} strokeWidth="1" strokeLinejoin="round" />
            <path
              d="M5.8 20L10.2 21M6.2 23.2L10.4 22.8M30.2 20L25.8 21M29.8 23.2L25.6 22.8"
              stroke={stroke}
              strokeWidth="1.35"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* 9. Cáliz */}
        {safeShape === 'chalice' && (
          <g>
            <path
              d="M9.5 7H26.5L24.5 15.5C23.8 18.5 21.2 20.5 18 20.5C14.8 20.5 12.2 18.5 11.5 15.5L9.5 7Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M18 20.5V26.8M11.8 29.8H24.2L21.5 26.8H14.5L11.8 29.8Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <line x1="11.5" y1="10.5" x2="24.5" y2="10.5" stroke={stroke} strokeWidth="1.35" />
          </g>
        )}

        {/* 10. Peón */}
        {safeShape === 'pawn' && (
          <g>
            <circle cx="18" cy="10.2" r="5" fill={color} stroke={stroke} strokeWidth="1.8" />
            <path
              d="M12.8 16.5H23.2L21.5 20.5L25.8 27.6C26.5 28.8 25.7 30.4 24.2 30.4H11.8C10.3 30.4 9.5 28.8 10.2 27.6L14.5 20.5L12.8 16.5Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* 11. Dado */}
        {safeShape === 'die' && (
          <g>
            <rect
              x="6"
              y="6"
              width="24"
              height="24"
              rx="5"
              fill={color}
              stroke={stroke}
              strokeWidth="1.8"
            />
            <circle cx="12.6" cy="12.6" r="1.9" fill={innerCream} stroke={stroke} strokeWidth="1" />
            <circle cx="23.4" cy="12.6" r="1.9" fill={innerCream} stroke={stroke} strokeWidth="1" />
            <circle cx="18" cy="18" r="1.9" fill={innerCream} stroke={stroke} strokeWidth="1" />
            <circle cx="12.6" cy="23.4" r="1.9" fill={innerCream} stroke={stroke} strokeWidth="1" />
            <circle cx="23.4" cy="23.4" r="1.9" fill={innerCream} stroke={stroke} strokeWidth="1" />
          </g>
        )}

        {/* 12. Arco */}
        {safeShape === 'bow' && (
          <g>
            <path
              d="M13 6C21 7.8 25 12.6 25 18C25 23.4 21 28.2 13 30L11.5 27.2C17.8 25.6 21.2 22.1 21.2 18C21.2 13.9 17.8 10.4 11.5 8.8L13 6Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <line x1="12.5" y1="7.2" x2="12.5" y2="28.8" stroke={stroke} strokeWidth="1.4" />
            <path
              d="M6.5 18H29.5M25.5 14.5L30 18L25.5 21.5"
              stroke={stroke}
              strokeWidth="1.85"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* 13. Hacha */}
        {safeShape === 'axe' && (
          <g transform="rotate(32 18 18)">
            <rect
              x="16.2"
              y="5.8"
              width="3.6"
              height="24.8"
              rx="1.5"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
            />
            <path
              d="M19.8 9C23.5 8.6 27.5 6.8 29.5 5.8C30.6 10.8 30.6 17 29.5 21.5C27.5 20.5 23.5 18.6 19.8 18.2V9Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <path
              d="M16.2 11.2C13.5 10.9 11 9.8 9.5 9C8.8 12 8.8 15.5 9.5 18.4C11 17.6 13.5 16.5 16.2 16.2V11.2Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* 14. Búho */}
        {safeShape === 'raven' && (
          <g>
            <path
              d="M10.8 8.2L14.5 11.2H21.5L25.2 8.2L26.2 15.6C26.2 22.8 22.6 28 18 30C13.4 28 9.8 22.8 9.8 15.6L10.8 8.2Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <circle cx="14.4" cy="15.4" r="2.2" fill={innerCream} stroke={stroke} strokeWidth="1.35" />
            <circle cx="21.6" cy="15.4" r="2.2" fill={innerCream} stroke={stroke} strokeWidth="1.35" />
            <circle cx="14.4" cy="15.4" r="0.8" fill={stroke} />
            <circle cx="21.6" cy="15.4" r="0.8" fill={stroke} />
            <path d="M16.5 18.4L18 21L19.5 18.4Z" fill="#D98A28" stroke={stroke} strokeWidth="1.2" />
          </g>
        )}

        {/* 15. Llave */}
        {safeShape === 'key' && (
          <g transform="rotate(-35 18 18)">
            <circle
              cx="12.2"
              cy="18"
              r="5.8"
              fill={color}
              stroke={stroke}
              strokeWidth="1.8"
            />
            <circle cx="12.2" cy="18" r="2.2" fill={innerCream} stroke={stroke} strokeWidth="1.35" />
            <path
              d="M18 16.4H30.5V19.6H27.4V23.2H24.4V19.6H21.8V22.2H19.4V19.6H18V16.4Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* 16. Barco */}
        {safeShape === 'ship' && (
          <g>
            <path
              d="M18 5.2V22.5M18 6.4L28.5 19.5H18V6.4ZM18 9.5L9.5 19.5H18V9.5Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M6.2 22.8H29.8L26.2 29.6H9.8L6.2 22.8Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </g>
        )}
      </svg>
    </span>
  );
}

export function CandleIcon({
  className = 'h-4.5 w-4.5',
  lit = true,
}: {
  className?: string;
  lit?: boolean;
}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M12 2.4C13.6 4.6 14.5 6.4 14.5 7.9C14.5 9.3 13.4 10.4 12 10.4C10.6 10.4 9.5 9.3 9.5 7.9C9.5 6.4 10.4 4.6 12 2.4Z"
        fill={lit ? '#D98A28' : 'none'}
        stroke={lit ? '#D98A28' : 'currentColor'}
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <rect
        x="8.5"
        y="12"
        width="7"
        height="8.8"
        rx="1.5"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path d="M6.5 21H17.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function LeaderCrownBadge({ label = 'Líder' }: { label?: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md border border-[#8A5512] bg-[var(--accent-gold)] px-2 py-0.5 text-[11px] font-extrabold text-[var(--accent-gold-ink)] shadow-xs"
      title={label}
    >
      <Crown className="h-3.5 w-3.5" strokeWidth={2.25} />
      {label}
    </span>
  );
}
