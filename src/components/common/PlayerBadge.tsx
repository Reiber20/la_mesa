interface PlayerBadgeProps {
  name: string;
  color: string;
  size?: 'sm' | 'md';
}

export function PlayerBadge({ name, color, size = 'md' }: PlayerBadgeProps) {
  const initial = name.trim().charAt(0).toUpperCase() || '?';
  return (
    <span className="inline-flex items-center gap-2 min-w-0">
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white shadow-xs ${
          size === 'sm' ? 'h-6 w-6 text-xs' : 'h-8 w-8 text-sm'
        }`}
        style={{ backgroundColor: color }}
      >
        {initial}
      </span>
      <span className="truncate font-semibold text-slate-900 dark:text-slate-100">{name}</span>
    </span>
  );
}
