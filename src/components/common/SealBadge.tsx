interface SealBadgeProps {
  tier: string;
  size?: "xs" | "sm" | "md";
}

const SEAL_STYLE: Record<string, string> = {
  无双: "bg-[#A63428]/25 text-[#F2796B] border-[#A63428]",
  谋主: "bg-[#2E6B9E]/25 text-[#7CC0F5] border-[#2E6B9E]",
  良将: "bg-[#C8A355]/20 text-[#E8C982] border-[#C8A355]",
  谋士: "bg-[#2E6B9E]/15 text-[#8FBCE0] border-[#2E6B9E]/60",
  裨将: "bg-[#5C4E3C]/30 text-[#C8BBA4] border-[#6B5832]",
  白身: "bg-[#2D2620] text-[#8E8473] border-[#4A3B2C]",
};

export function SealBadge({ tier, size = "sm" }: SealBadgeProps) {
  const cls = SEAL_STYLE[tier] ?? SEAL_STYLE["白身"];
  const sizeCls =
    size === "xs"
      ? "px-1.5 py-0.5 text-[10px]"
      : size === "md"
        ? "px-2.5 py-0.5 text-xs"
        : "px-2 py-0.5 text-[11px]";

  return (
    <span
      className={`inline-flex items-center justify-center rounded-sm border font-serif-cn font-semibold tracking-wider ${cls} ${sizeCls}`}
    >
      {tier}
    </span>
  );
}

interface PotentialPillProps {
  tier: string;
  score?: number;
  color: string;
  compact?: boolean;
}

export function PotentialPill({ tier, score, color, compact }: PotentialPillProps) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-[11px] font-semibold tracking-tight"
      style={{
        color,
        borderColor: `${color}66`,
        backgroundColor: `${color}18`,
      }}
    >
      <span>{tier}</span>
      {!compact && score != null && <span className="opacity-80">{score}</span>}
    </span>
  );
}
