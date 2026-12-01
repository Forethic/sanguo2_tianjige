import { useEffect, useState } from "react";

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
  xl: "w-[84px] h-[102px] text-2xl",
};

export function GeneralAvatar({
  src,
  name,
  size = "md",
  highlight = false,
}: GeneralAvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-[4px] border bg-[#15110E] flex items-center justify-center transition-all ${
        highlight
          ? "border-[#E8C982] shadow-[0_0_0_1px_rgba(232,201,130,0.35),0_4px_12px_rgba(0,0,0,0.45)]"
          : "border-[#544434] shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
      } ${SIZE_MAP[size]}`}
    >
      {!failed ? (
        <>
          <img
            src={src}
            alt={name}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 shadow-[inset_0_0_10px_rgba(18,14,10,0.55)] ring-1 ring-inset ring-[#E8C982]/15"
          />
        </>
      ) : (
        <span className="font-serif-cn font-bold text-[#E8C982]">
          {name.slice(0, 1)}
        </span>
      )}
    </div>
  );
}
