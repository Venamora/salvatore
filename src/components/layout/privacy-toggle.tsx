"use client";

import { Eye, EyeOff } from "lucide-react";
import { motion } from "framer-motion";
import { usePrivacyMode } from "@/hooks/use-privacy-mode";
import { springs } from "@/lib/motion";

export function PrivacyToggle() {
  const { isBalanceHidden, toggleBalanceVisibility } = usePrivacyMode();

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.92 }}
      transition={springs.tactile}
      onClick={toggleBalanceVisibility}
      aria-pressed={isBalanceHidden}
      aria-label={isBalanceHidden ? "Show balances" : "Hide balances"}
      className="glass-nav flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
    >
      {isBalanceHidden ? (
        <EyeOff className="h-[19px] w-[19px]" strokeWidth={1.75} />
      ) : (
        <Eye className="h-[19px] w-[19px]" strokeWidth={1.75} />
      )}
    </motion.button>
  );
}
