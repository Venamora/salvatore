import {
  ArrowDownLeft,
  ArrowLeftRight,
  Briefcase,
  Car,
  CircleEllipsis,
  Coffee,
  CreditCard,
  Film,
  Gift,
  HeartPulse,
  Landmark,
  Laptop,
  ShoppingBag,
  ShoppingBasket,
  Smartphone,
  TrendingUp,
  Utensils,
  Wallet,
  Zap,
} from "lucide-react";

interface AppIconProps {
  name: string | null | undefined;
  className?: string;
  strokeWidth?: number;
}

export function AppIcon({
  name,
  className,
  strokeWidth = 1.75,
}: AppIconProps) {
  switch (name) {
    case "utensils":
      return <Utensils className={className} strokeWidth={strokeWidth} />;
    case "coffee":
      return <Coffee className={className} strokeWidth={strokeWidth} />;
    case "car":
      return <Car className={className} strokeWidth={strokeWidth} />;
    case "shopping-basket":
      return <ShoppingBasket className={className} strokeWidth={strokeWidth} />;
    case "zap":
      return <Zap className={className} strokeWidth={strokeWidth} />;
    case "shopping-bag":
      return <ShoppingBag className={className} strokeWidth={strokeWidth} />;
    case "film":
      return <Film className={className} strokeWidth={strokeWidth} />;
    case "heart-pulse":
      return <HeartPulse className={className} strokeWidth={strokeWidth} />;
    case "arrow-left-right":
      return <ArrowLeftRight className={className} strokeWidth={strokeWidth} />;
    case "briefcase":
      return <Briefcase className={className} strokeWidth={strokeWidth} />;
    case "laptop":
      return <Laptop className={className} strokeWidth={strokeWidth} />;
    case "gift":
      return <Gift className={className} strokeWidth={strokeWidth} />;
    case "trending-up":
      return <TrendingUp className={className} strokeWidth={strokeWidth} />;
    case "landmark":
      return <Landmark className={className} strokeWidth={strokeWidth} />;
    case "smartphone":
      return <Smartphone className={className} strokeWidth={strokeWidth} />;
    case "wallet":
      return <Wallet className={className} strokeWidth={strokeWidth} />;
    case "credit-card":
      return <CreditCard className={className} strokeWidth={strokeWidth} />;
    case "arrow-down-left":
      return <ArrowDownLeft className={className} strokeWidth={strokeWidth} />;
    default:
      return <CircleEllipsis className={className} strokeWidth={strokeWidth} />;
  }
}

export function getDefaultWalletIcon(
  type: "bank" | "ewallet" | "cash" | "credit",
): string {
  switch (type) {
    case "bank":
      return "landmark";
    case "ewallet":
      return "smartphone";
    case "cash":
      return "wallet";
    case "credit":
      return "credit-card";
  }
}

export const WALLET_PRESET_META = [
  { id: "ocean-blue", label: "Ocean", className: "wallet-ocean-blue" },
  { id: "aqua-mint", label: "Aqua", className: "wallet-aqua-mint" },
  { id: "royal-violet", label: "Violet", className: "wallet-royal-violet" },
  { id: "sunset-coral", label: "Coral", className: "wallet-sunset-coral" },
  { id: "graphite-cash", label: "Graphite", className: "wallet-graphite-cash" },
  { id: "obsidian-card", label: "Obsidian", className: "wallet-obsidian-card" },
] as const;

export function getWalletPresetClass(preset: string): string {
  const match = WALLET_PRESET_META.find((item) => item.id === preset);
  return match?.className ?? "wallet-ocean-blue";
}

export function getWalletTypeLabel(
  type: "bank" | "ewallet" | "cash" | "credit",
): string {
  switch (type) {
    case "bank":
      return "Bank";
    case "ewallet":
      return "E-Wallet";
    case "cash":
      return "Cash";
    case "credit":
      return "Credit";
  }
}
