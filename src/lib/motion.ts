import type { Transition } from "framer-motion";

export const springs = {
  /** Active navbar lens slide and interactive chip toggles */
  snappy: { type: "spring", stiffness: 420, damping: 32, mass: 0.75 },
  /** Bottom sheet drawers and card expansions */
  sheet: { type: "spring", stiffness: 320, damping: 34, mass: 0.9 },
  /** Tactile press feedback for elevated '+' orb and primary controls */
  tactile: { type: "spring", stiffness: 500, damping: 28 },
} as const satisfies Record<string, Transition>;
