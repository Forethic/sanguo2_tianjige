import { useEffect, useState } from "react";
import { Sword, Book, Sparkles, Shield, ScrollText } from "lucide-react";
import type { ItemCategory } from "../../types/encyclopedia";

interface ItemIconProps {
  src: string;
  name: string;
  category?: ItemCategory;
  size?: "xs" | "sm" | "md" | "lg";
  legendary?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<ItemIconProps["size"]>, string> = {
  xs: "h-6 w-6 rounded-[4px] p-0.5",
  sm: "h-9 w-9 rounded-md p-0.5",
  md: "h-12 w-12 rounded-lg p-1",
  lg: "h-16 w-16 rounded-xl p-1.5",
};

export function ItemIcon({
  src,
  name,
  category = "weapon",
  size = "md",
  legendary = false,
}: ItemIconProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const FallbackIcon =
    category === "weapon"
      ? Sword
      : category === "book"
        ? Book
        : category === "formationBook"
          ? ScrollText
          : category === "troopSeal"
            ? Shield
            : Sparkles;

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden border bg-gradient-to-b from-[#16110D] to-[#231B15] ${
        legendary
          ? "border-[#E8C982]/85 shadow-[0_0_0_1px_rgba(232,201,130,0.28),0_4px_14px_rgba(200,163,85,0.24)]"
          : "border-[#544434] shadow-[inset_0_1px_0_rgba(236,208,139,0.08),0_2px_6px_rgba(0,0,0,0.35)]"
      } ${SIZE_CLASSES[size]}`}
    >
      {!failed ? (
        <img
          src={src}
          alt={name}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)]"
        />
      ) : (
        <FallbackIcon
          className="h-1/2 w-1/2 text-gold-bright/80"
          aria-hidden="true"
        />
      )}
      {legendary && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-[#FFD700]/25"
        />
      )}
    </div>
  );
}
