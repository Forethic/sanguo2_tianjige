interface StatBarProps {
  label: string;
  value: number;
  max?: number;
  color: string;
  bonus?: number;
}

export function StatBar({ label, value, max = 100, color, bonus }: StatBarProps) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#A89E8C]">{label}</span>
        <span className="font-mono font-semibold text-[#E6DAC0]">
          {value}
          {bonus != null && bonus > 0 && (
            <span className="ml-1 text-[11px] text-[#3CB371]">(+{bonus})</span>
          )}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#181310]">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
