import { Crown } from 'lucide-react';
import { PLAYER_TOKEN_SHAPES, type PlayerTokenShape } from '../../types/models';

interface PlayerTokenProps {
  color: string;
  shape?: PlayerTokenShape | string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  isLeader?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PlayerTokenProps['size']>, string> = {
  xs: 'h-4.5 w-4.5',
  sm: 'h-6 w-6',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
};

const VALID_SHAPES = new Set<string>(PLAYER_TOKEN_SHAPES.map((s) => s.id));

function normalizeShape(shape?: string): PlayerTokenShape {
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
  const stroke = '#2A211B';
  const safeShape = normalizeShape(shape);

  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center ${className}`}>
      {isLeader && (
        <svg
          viewBox="0 0 24 14"
          aria-hidden="true"
          className={`pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 drop-shadow-xs ${
            size === 'xs'
              ? 'h-2.5 w-3.5'
              : size === 'sm'
                ? 'h-3 w-4'
                : size === 'lg'
                  ? 'h-4 w-5.5'
                  : 'h-3.5 w-4.5'
          }`}
        >
          <path
            d="M2.5 12L4 4L8.5 7.5L12 2L15.5 7.5L20 4L21.5 12H2.5Z"
            fill="#D99B30"
            stroke="#2A211B"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      )}

      <svg
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${SIZE_CLASSES[size]}`}
      >
        {/* 1. Meeple clásico */}
        {safeShape === 'meeple' && (
          <path
            d="M18 4.8C15.6 4.8 13.8 6.5 13.8 8.8C13.8 10.1 14.4 11.2 15.3 12L7.7 14.6C6.4 15.1 5.7 16.5 6.2 17.7C6.6 18.8 7.7 19.4 8.9 19.2L12.7 18.4L10.5 28.2C10.2 29.6 11.2 30.8 12.6 30.8H15.3L17.3 23.2C17.5 22.5 18.5 22.5 18.7 23.2L20.7 30.8H23.4C24.8 30.8 25.8 29.6 25.5 28.2L23.3 18.4L27.1 19.2C28.3 19.4 29.4 18.8 29.8 17.7C30.3 16.5 29.6 15.1 28.3 14.6L20.7 12C21.6 11.2 22.2 10.1 22.2 8.8C22.2 6.5 20.4 4.8 18 4.8Z"
            fill={color}
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
        )}

        {/* 2. Yelmo de caballero */}
        {safeShape === 'helmet' && (
          <g>
            <path
              d="M9 17.5C9 10.8 13 6.5 18 6.5C23 6.5 27 10.8 27 17.5V27.5L21 30.5H15L9 27.5V17.5Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <path
              d="M18 4V9.5M11.5 17.5H24.5M18 17.5V28"
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinecap="round"
            />
            <path
              d="M12.5 20.5H15.5M20.5 20.5H23.5"
              stroke="#FAF5EB"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* 3. Espada (Excalibur) */}
        {safeShape === 'sword' && (
          <g>
            <path
              d="M18 4L21 9.5V22H15V9.5L18 4Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <path
              d="M10.5 22H25.5V24.8H20V29.5L18 31.5L16 29.5V24.8H10.5V22Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <line x1="18" y1="8.5" x2="18" y2="21.5" stroke={stroke} strokeWidth="1.4" />
          </g>
        )}

        {/* 4. Escudo heráldico */}
        {safeShape === 'shield' && (
          <g>
            <path
              d="M18 4.8L28.8 8.7V17.4C28.8 24.1 24.1 28.9 18 31.2C11.9 28.9 7.2 24.1 7.2 17.4V8.7L18 4.8Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <path
              d="M18 6V30M8.2 15.5H27.8"
              stroke={stroke}
              strokeWidth="1.4"
              strokeOpacity="0.65"
            />
          </g>
        )}

        {/* 5. Corona real */}
        {safeShape === 'crown' && (
          <g>
            <path
              d="M5.5 12L11.5 18.2L18 8.5L24.5 18.2L30.5 12L28 28.5H8L5.5 12Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <line x1="8.5" y1="24.8" x2="27.5" y2="24.8" stroke={stroke} strokeWidth="1.5" />
          </g>
        )}

        {/* 6. Sombrero de mago (Merlín) */}
        {safeShape === 'wizard' && (
          <g>
            <path
              d="M21 5.5L13 15.5L11 25.5H25L22.5 14L26.5 9.5L21 5.5Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <ellipse
              cx="18"
              cy="26.5"
              rx="12.5"
              ry="3.6"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
            />
          </g>
        )}

        {/* 7. Torre de castillo */}
        {safeShape === 'tower' && (
          <g>
            <path
              d="M10 8H13.5V11H16.2V8H19.8V11H22.5V8H26V14.5L24 16.5V29.5H12V16.5L10 14.5V8Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <path
              d="M15.5 29.5V23.5C15.5 22.1 16.6 21 18 21C19.4 21 20.5 22.1 20.5 23.5V29.5H15.5Z"
              fill="#FAF5EB"
              stroke={stroke}
              strokeWidth="1.5"
            />
          </g>
        )}

        {/* 8. Dragón */}
        {safeShape === 'dragon' && (
          <g>
            <path
              d="M25.5 8.5L29 6L27.5 10.5L30.5 13L25.5 14.5C24.5 18 22.5 20.5 22.5 24.5L27 29.5H12.5C9.5 29.5 7 27 7 23.5C7 20 9.8 18.2 12.5 19.5C12.5 15.5 15.5 12 19.5 10.5L18.5 6.5L22.5 9L25.5 8.5Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <circle cx="24" cy="11.5" r="1.2" fill="#FAF5EB" />
          </g>
        )}

        {/* 9. Cáliz (Grial) */}
        {safeShape === 'chalice' && (
          <g>
            <path
              d="M9.5 7H26.5L24.5 15.5C23.8 18.5 21.2 20.5 18 20.5C14.8 20.5 12.2 18.5 11.5 15.5L9.5 7Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <path
              d="M18 20.5V27M12 29.5H24L21.5 27H14.5L12 29.5Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* 10. Peón de ajedrez */}
        {safeShape === 'pawn' && (
          <g>
            <circle cx="18" cy="10.2" r="5" fill={color} stroke={stroke} strokeWidth="1.75" />
            <path
              d="M13 16.5H23L21.5 20.5L25.8 27.5C26.5 28.7 25.7 30.3 24.2 30.3H11.8C10.3 30.3 9.5 28.7 10.2 27.5L14.5 20.5L13 16.5Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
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
              strokeWidth="1.75"
            />
            <circle cx="12.8" cy="12.8" r="1.9" fill="#FAF5EB" stroke={stroke} strokeWidth="1" />
            <circle cx="23.2" cy="12.8" r="1.9" fill="#FAF5EB" stroke={stroke} strokeWidth="1" />
            <circle cx="18" cy="18" r="1.9" fill="#FAF5EB" stroke={stroke} strokeWidth="1" />
            <circle cx="12.8" cy="23.2" r="1.9" fill="#FAF5EB" stroke={stroke} strokeWidth="1" />
            <circle cx="23.2" cy="23.2" r="1.9" fill="#FAF5EB" stroke={stroke} strokeWidth="1" />
          </g>
        )}

        {/* 12. Arco y flecha */}
        {safeShape === 'bow' && (
          <g>
            <path
              d="M14 6.5C22.5 8.5 26 13.5 26 18C26 22.5 22.5 27.5 14 29.5"
              stroke={color}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M14 6.5C22.5 8.5 26 13.5 26 18C26 22.5 22.5 27.5 14 29.5"
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinecap="round"
            />
            <line x1="14" y1="6.5" x2="14" y2="29.5" stroke={stroke} strokeWidth="1.4" />
            <path
              d="M7 18H29.5M25.5 14.5L30 18L25.5 21.5"
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* 13. Hacha medieval */}
        {safeShape === 'axe' && (
          <g>
            <rect
              x="16.2"
              y="6"
              width="3.6"
              height="24.5"
              rx="1.5"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
            />
            <path
              d="M19.8 9.5C23.5 9 27.5 7 29.5 6C30.5 11 30.5 17 29.5 21.5C27.5 20.5 23.5 18.5 19.8 18V9.5Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <path
              d="M16.2 11.5C13.5 11.2 11 10 9.5 9.2C8.8 12.2 8.8 15.5 9.5 18.5C11 17.7 13.5 16.5 16.2 16.2V11.5Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* 14. Búho / Cuervo */}
        {safeShape === 'raven' && (
          <g>
            <path
              d="M11 8.5L14.5 11.5H21.5L25 8.5L26 15.5C26 22.5 22.5 27.5 18 29.5C13.5 27.5 10 22.5 10 15.5L11 8.5Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <circle cx="14.5" cy="15.5" r="2" fill="#FAF5EB" stroke={stroke} strokeWidth="1.3" />
            <circle cx="21.5" cy="15.5" r="2" fill="#FAF5EB" stroke={stroke} strokeWidth="1.3" />
            <path d="M16.5 18.5L18 21L19.5 18.5Z" fill="#D99B30" stroke={stroke} strokeWidth="1.2" />
          </g>
        )}

        {/* 15. Llave antigua */}
        {safeShape === 'key' && (
          <g>
            <circle
              cx="12.5"
              cy="18"
              r="6"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
            />
            <circle cx="12.5" cy="18" r="2.2" fill="#FBF8F1" stroke={stroke} strokeWidth="1.3" />
            <path
              d="M18.5 16.5H30.5V19.5H27.5V23H24.5V19.5H22V22H19.5V19.5H18.5V16.5Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* 16. Barco de vela */}
        {safeShape === 'ship' && (
          <g>
            <path
              d="M18 5.5V22.5M18 6.5L28.5 19.5H18V6.5ZM18 9.5L9.5 19.5H18V9.5Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <path
              d="M6.5 23H29.5L26 29.5H10L6.5 23Z"
              fill={color}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
          </g>
        )}
      </svg>
    </span>
  );
}

export function CandleIcon({ className = 'h-4.5 w-4.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M12 2.5C13.6 4.7 14.5 6.4 14.5 7.9C14.5 9.3 13.4 10.4 12 10.4C10.6 10.4 9.5 9.3 9.5 7.9C9.5 6.4 10.4 4.7 12 2.5Z"
        fill="#E0A943"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <rect
        x="8.5"
        y="12"
        width="7"
        height="9"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.85"
      />
      <path d="M6.5 21H17.5" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" />
    </svg>
  );
}

export function LeaderCrownBadge({ label = 'Líder' }: { label?: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md border border-[#8A5F16] bg-[var(--accent-gold)] px-2 py-0.5 text-[11px] font-extrabold text-[var(--accent-gold-ink)] shadow-xs"
      title={label}
    >
      <Crown className="h-3.5 w-3.5" strokeWidth={2.25} />
      {label}
    </span>
  );
}
