import type { PlayerTokenShape } from '../../types/models';
import { PlayerToken } from './PlayerToken';

interface PlayerBadgeProps {
  name: string;
  color: string;
  tokenShape?: PlayerTokenShape;
  size?: 'sm' | 'md';
}

export function PlayerBadge({ name, color, tokenShape = 'meeple', size = 'md' }: PlayerBadgeProps) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <PlayerToken color={color} shape={tokenShape} size={size === 'sm' ? 'sm' : 'md'} />
      <span className="truncate font-bold text-[var(--ink)]">{name}</span>
    </span>
  );
}
