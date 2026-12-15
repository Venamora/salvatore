"use client";

import { AnimatePresence, motion } from "framer-motion";
import { usePrivacyMode } from "@/hooks/use-privacy-mode";
import { formatIdr, formatSignedIdr } from "@/lib/format";
import { cn } from "@/lib/utils";

interface MoneyTextProps {
  amount: number;
  direction?: "in" | "out";
  className?: string;
}

export function MoneyText({ amount, direction, className }: MoneyTextProps) {
  const { isBalanceHidden } = usePrivacyMode();

  const formatted = direction
    ? formatSignedIdr(amount, direction, { hidden: isBalanceHidden })
    : formatIdr(amount, { hidden: isBalanceHidden });

  return (
    <span className={cn("inline-block tabular-nums", className)}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={isBalanceHidden ? "masked" : "visible"}
          initial={{ opacity: 0, filter: "blur(4px)" }}
          animate={{ opacity: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, filter: "blur(4px)" }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className="inline-block"
        >
          {formatted}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
