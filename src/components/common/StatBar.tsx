interface StatBarProps {
  label: string;
  value: number;
  max?: number;
  color: string;
  bonus?: number;
}

export function StatBar({ label, value, max = 100, color, bonus }: StatBarProps) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-ink-secondary">{label}</span>
        <span className="font-mono font-bold text-ink-primary">
          {value}
          {bonus != null && bonus > 0 && (
            <span className="ml-1 text-[11px] text-jade-bright">(+{bonus})</span>
          )}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
        className="h-2 w-full overflow-hidden rounded-full border border-[#352B21] bg-[#16120E] p-[1px]"
      >
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${pct}%`,
            background: `linear-gradient(90deg, ${color}B8 0%, ${color} 100%)`,
          }}
        />
      </div>
    </div>
  );
}
