import { Star } from "lucide-react";

interface SealBadgeProps {
  tier: string;
  size?: "xs" | "sm" | "md";
}

const SEAL_STYLE: Record<string, string> = {
  无双: "bg-[#B5382B]/28 text-[#FF9B8E] border-[#C94B3D] shadow-[inset_0_0_0_1px_rgba(255,155,142,0.16)]",
  谋主: "bg-[#3576AD]/28 text-[#96D0FA] border-[#4A8EC7] shadow-[inset_0_0_0_1px_rgba(150,208,250,0.16)]",
  良将: "bg-[#C8A355]/22 text-[#F0D594] border-[#C8A355]/80 shadow-[inset_0_0_0_1px_rgba(240,213,148,0.12)]",
  谋士: "bg-[#3576AD]/18 text-[#A2CFF2] border-[#4A8EC7]/65",
  裨将: "bg-[#5E4F3D]/35 text-[#D8CCB6] border-[#7B6436]",
  白身: "bg-[#2C251E] text-[#A89E8C] border-[#4A3C2D]",
};

export function SealBadge({ tier, size = "sm" }: SealBadgeProps) {
  const cls = SEAL_STYLE[tier] ?? SEAL_STYLE["白身"];
  const sizeCls =
    size === "xs"
      ? "px-1.5 py-[1px] text-[10px]"
      : size === "md"
        ? "px-2.5 py-0.5 text-xs"
        : "px-2 py-0.5 text-[11px]";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-[3px] border font-serif-cn font-bold tracking-[0.12em] ${cls} ${sizeCls}`}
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

export function PotentialPill({
  tier,
  score,
  color,
  compact,
}: PotentialPillProps) {
  const isTop = tier.includes("SSS") || tier.includes("SS");
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 rounded-[4px] border px-1.5 py-0.5 text-[11px] font-semibold tracking-tight"
      style={{
        color,
        borderColor: `${color}70`,
        backgroundColor: `${color}1C`,
      }}
    >
      {isTop && <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />}
      <span>{tier}</span>
      {!compact && score != null && (
        <span className="font-mono text-[10px] opacity-85">{score}</span>
      )}
    </span>
  );
}
