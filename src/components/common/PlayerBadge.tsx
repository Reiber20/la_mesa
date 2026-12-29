import type { PlayerTokenShape } from '../../types/models';
import { PlayerToken } from './PlayerToken';

interface PlayerBadgeProps {
  name: string;
  color: string;
  tokenShape?: PlayerTokenShape | string;
  isLeader?: boolean;
  size?: 'sm' | 'md';
}

export function PlayerBadge({
  name,
  color,
  tokenShape = 'meeple',
  isLeader = false,
  size = 'md',
}: PlayerBadgeProps) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <PlayerToken
        color={color}
        shape={tokenShape}
        isLeader={isLeader}
        size={size === 'sm' ? 'sm' : 'md'}
      />
      <span className="font-display truncate font-bold text-[var(--ink)]">{name}</span>
    </span>
  );
}
