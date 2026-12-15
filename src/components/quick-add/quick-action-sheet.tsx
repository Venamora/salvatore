"use client";

import { useEffect } from "react";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { Camera, PenLine, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  type QuickAddTab,
  useQuickAddSheet,
} from "@/hooks/use-quick-add-sheet";
import { springs } from "@/lib/motion";
import { cn } from "@/lib/utils";

const QUICK_ADD_TABS: Array<{
  id: QuickAddTab;
  label: string;
  icon: typeof Sparkles;
}> = [
  { id: "ai", label: "AI Quick", icon: Sparkles },
  { id: "scan", label: "Scan Bill", icon: Camera },
  { id: "manual", label: "Manual", icon: PenLine },
];

export function QuickActionSheet() {
  const { isOpen, activeTab, setActiveTab, close } = useQuickAddSheet();

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, close]);

  function handleDragEnd(
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) {
    if (info.offset.y > 90 || info.velocity.y > 450) {
      close();
    }
  }

  return (
    <AnimatePresence>
      {isOpen ? (
        <>
          {/* Backdrop below FloatingGlassNav (z-[60]) */}
          <motion.div
            key="quick-add-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={close}
            aria-hidden="true"
            className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[2px] dark:bg-black/50"
          />

          {/* Swipe-down Liquid Glass Bottom Sheet */}
          <motion.section
            key="quick-add-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Quick Add Transaction"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={springs.sheet}
            drag="y"
            dragConstraints={{ top: 0 }}
            dragElastic={{ top: 0.06, bottom: 0.35 }}
            onDragEnd={handleDragEnd}
            className="glass-sheet fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[82dvh] w-full max-w-[460px] overflow-y-auto rounded-t-[28px] px-5 pt-3 pb-[calc(100px+env(safe-area-inset-bottom))]"
          >
            {/* iOS Drag Handle */}
            <div className="mb-3 flex justify-center">
              <span
                aria-hidden="true"
                className="h-1.5 w-10 rounded-full bg-[var(--text-tertiary)]/40"
              />
            </div>

            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-bold tracking-[-0.015em] text-[var(--text-primary)]">
                Quick Add
              </h2>
              <Badge className="rounded-full bg-[var(--accent-primary-soft)] text-[11px] font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)]">
                Shell Preview
              </Badge>
            </div>

            {/* 3-Mode iOS Segmented Control */}
            <div
              role="tablist"
              aria-label="Quick add mode"
              className="mt-4 grid grid-cols-3 gap-1 rounded-2xl bg-[var(--surface-subtle)]/80 p-1"
            >
              {QUICK_ADD_TABS.map((tab) => {
                const selected = activeTab === tab.id;
                const Icon = tab.icon;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "relative flex h-10 items-center justify-center gap-1.5 rounded-[12px] text-[13px] font-semibold transition-colors",
                      selected
                        ? "text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)]",
                    )}
                  >
                    {selected ? (
                      <motion.span
                        layoutId="quickAddTab"
                        transition={springs.snappy}
                        className="absolute inset-0 rounded-[12px] bg-[var(--surface-card)] shadow-xs"
                      />
                    ) : null}
                    <Icon
                      className={cn(
                        "relative z-10 h-4 w-4",
                        selected ? "text-[var(--accent-primary)]" : "",
                      )}
                      strokeWidth={1.75}
                    />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Phase 3 Tab Preview Panels */}
            <div className="mt-4">
              {activeTab === "ai" ? (
                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
                  <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--text-primary)]">
                    <Sparkles
                      className="h-4 w-4 text-[var(--accent-primary)]"
                      strokeWidth={1.75}
                    />
                    Natural Language AI Entry
                  </div>
                  <p className="mt-1.5 text-[13px] leading-[18px] text-[var(--text-secondary)]">
                    Type casual Indonesian or English like{" "}
                    <span className="font-medium text-[var(--text-primary)]">
                      &ldquo;28 rb kopi kenangan tadi jam 2&rdquo;
                    </span>{" "}
                    for a 1-tap confirmation card.
                  </p>
                  <div className="mt-3 rounded-[14px] border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-3.5 py-3 text-[13px] text-[var(--text-tertiary)]">
                    Gemini Flash parser will be wired in Phase 5.
                  </div>
                </div>
              ) : null}

              {activeTab === "scan" ? (
                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
                  <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--text-primary)]">
                    <Camera
                      className="h-4 w-4 text-[var(--accent-primary)]"
                      strokeWidth={1.75}
                    />
                    Scan Receipt &amp; Split Bill
                  </div>
                  <p className="mt-1.5 text-[13px] leading-[18px] text-[var(--text-secondary)]">
                    Capture a receipt photo from your iPhone camera, extract
                    items via Vision LLM, assign many-to-many shares, and
                    auto-create friend receivables.
                  </p>
                  <div className="mt-3 rounded-[14px] border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-3.5 py-3 text-[13px] text-[var(--text-tertiary)]">
                    Vision OCR &amp; 4-step Split Bill wizard arrive in Phase 6.
                  </div>
                </div>
              ) : null}

              {activeTab === "manual" ? (
                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
                  <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--text-primary)]">
                    <PenLine
                      className="h-4 w-4 text-[var(--accent-primary)]"
                      strokeWidth={1.75}
                    />
                    Manual Entry (Expense · Income · Transfer)
                  </div>
                  <p className="mt-1.5 text-[13px] leading-[18px] text-[var(--text-secondary)]">
                    Record expenses, income, or wallet-to-wallet transfers with
                    atomic Neon PostgreSQL balance updates.
                  </p>
                  <div className="mt-3 rounded-[14px] border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-3.5 py-3 text-[13px] text-[var(--text-tertiary)]">
                    Manual transaction form will be wired in Phase 4.
                  </div>
                </div>
              ) : null}
            </div>
          </motion.section>
        </>
      ) : null}
    </AnimatePresence>
  );
}
