import { useState } from "react";

interface GeneralAvatarProps {
  src: string;
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
  highlight?: boolean;
}

const SIZE_MAP = {
  sm: "w-9 h-11 text-sm",
  md: "w-12 h-14 text-base",
  lg: "w-16 h-20 text-xl",
  xl: "w-20 h-24 text-2xl",
};

export function GeneralAvatar({
  src,
  name,
  size = "md",
  highlight = false,
}: GeneralAvatarProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-sm border bg-[#191410] flex items-center justify-center ${
        highlight ? "border-[#C8A355] ring-1 ring-[#C8A355]/40" : "border-[#4A3B2C]"
      } ${SIZE_MAP[size]}`}
    >
      {!failed ? (
        <img
          src={src}
          alt={name}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover pixel-portrait"
        />
      ) : (
        <span className="font-serif-cn font-bold text-[#C8A355]">
          {name.slice(0, 1)}
        </span>
      )}
    </div>
  );
}
