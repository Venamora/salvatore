"use client";

import { ViewTransition } from "react";
import { motion } from "framer-motion";
import { Home, PieChart, Plus, ReceiptText, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuickAddSheet } from "@/hooks/use-quick-add-sheet";
import { springs } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface NavTabItem {
  href: string;
  index: number;
  label: string;
  icon: typeof Home;
  matchExact?: boolean;
  showIndicator?: boolean;
}

interface FloatingGlassNavProps {
  hasUnpaidReceivables?: boolean;
}

export function FloatingGlassNav({
  hasUnpaidReceivables = false,
}: FloatingGlassNavProps) {
  const pathname = usePathname();
  const { isOpen, toggle, close } = useQuickAddSheet();

  const leftTabs: NavTabItem[] = [
    { href: "/", index: 0, label: "Home", icon: Home, matchExact: true },
    {
      href: "/activity",
      index: 1,
      label: "Activity & Analytics",
      icon: ReceiptText,
    },
  ];

  const rightTabs: NavTabItem[] = [
    {
      href: "/receivables",
      index: 2,
      label: "Receivables",
      icon: Users,
      showIndicator: hasUnpaidReceivables,
    },
    { href: "/plan", index: 3, label: "Budgets & Settings", icon: PieChart },
  ];

  const allTabs = [...leftTabs, ...rightTabs];

  function isActive(tab: NavTabItem): boolean {
    if (tab.matchExact) {
      return pathname === tab.href;
    }
    return pathname === tab.href || pathname.startsWith(`${tab.href}/`);
  }

  const currentIndex = allTabs.find((tab) => isActive(tab))?.index ?? 0;

  function renderTab(tab: NavTabItem) {
    const active = isActive(tab);
    const Icon = tab.icon;
    const transitionTypes =
      tab.index > currentIndex
        ? ["nav-forward"]
        : tab.index < currentIndex
          ? ["nav-back"]
          : undefined;

    return (
      <Link
        key={tab.href}
        href={tab.href}
        prefetch={true}
        transitionTypes={transitionTypes}
        onClick={() => {
          if (isOpen) close();
        }}
        aria-label={tab.label}
        aria-current={active ? "page" : undefined}
        className="relative flex h-12 w-full items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
      >
        {active ? (
          <ViewTransition
            name="nav-lens"
            share="nav-lens-morph"
            default="none"
          >
            <motion.span
              layoutId="navLens"
              transition={springs.snappy}
              className="absolute h-11 w-11 rounded-full border border-white/40 bg-[#007AFF]/14 dark:border-white/15 dark:bg-white/14"
            />
          </ViewTransition>
        ) : null}

        <span className="relative z-10 flex items-center justify-center">
          <Icon
            size={22}
            strokeWidth={1.75}
            className={cn(
              "transition-colors duration-150",
              active
                ? "text-[var(--accent-primary)]"
                : "text-[#0F172A]/55 dark:text-[#F8FAFC]/58",
            )}
          />
          {tab.showIndicator ? (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-[var(--semantic-warning)] ring-2 ring-white/80 dark:ring-[#1C1C1E]"
            />
          ) : null}
        </span>
      </Link>
    );
  }

  return (
    <nav
      aria-label="Primary navigation"
      style={{ viewTransitionName: "floating-glass-nav" }}
      className="fixed inset-x-4 bottom-[calc(12px+env(safe-area-inset-bottom))] z-[60] mx-auto max-w-[400px]"
    >
      <div className="glass-nav grid h-[62px] grid-cols-5 items-center rounded-full px-2">
        {leftTabs.map(renderTab)}

        {/* Slot 3: Elevated Ocean Blue Liquid Glass '+' / '×' Orb */}
        <div className="flex items-center justify-center">
          <motion.button
            type="button"
            onClick={toggle}
            whileTap={{ scale: 0.91 }}
            transition={springs.tactile}
            aria-label={isOpen ? "Close Quick Add" : "Quick Add Transaction"}
            aria-expanded={isOpen}
            className="glass-fab flex h-[54px] w-[54px] -translate-y-3.5 items-center justify-center rounded-full text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
          >
            <motion.span
              animate={{ rotate: isOpen ? 45 : 0 }}
              transition={springs.snappy}
              className="flex items-center justify-center"
            >
              <Plus size={25} strokeWidth={2.2} />
            </motion.span>
          </motion.button>
        </div>

        {rightTabs.map(renderTab)}
      </div>
    </nav>
  );
}
