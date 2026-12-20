import Image from "next/image";
import { cn } from "@/lib/utils";

interface SalvatoreLogoProps {
  size?: number;
  className?: string;
}

/**
 * Circular Obsidian + Gold Salvatore brand emblem.
 * Uses /icons/logo-salvatore-mark.png so swapping in a designer PNG updates all placements at once.
 */
export function SalvatoreLogo({ size = 36, className }: SalvatoreLogoProps) {
  const padding = Math.max(3, Math.round(size * 0.08));
  const innerSize = size - padding * 2;

  return (
    <span
      style={{ width: size, height: size, padding }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#D4AF37]/35 bg-[#0B0D12] shadow-sm",
        className,
      )}
    >
      <Image
        src="/icons/logo-salvatore-mark.png"
        alt="Salvatore logo"
        width={innerSize}
        height={innerSize}
        priority
        className="h-full w-full object-contain"
      />
    </span>
  );
}
