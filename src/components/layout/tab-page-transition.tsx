"use client";

import { ViewTransition } from "react";

interface TabPageTransitionProps {
  children: React.ReactNode;
}

/**
 * Wraps each top-level tab page so navigating right-to-left or left-to-right
 * triggers simultaneous GPU-accelerated directional slides via React 19.3
 * ViewTransition + Next.js 16 Link `transitionTypes`.
 */
export function TabPageTransition({ children }: TabPageTransitionProps) {
  return (
    <ViewTransition
      enter={{
        "nav-forward": "nav-forward",
        "nav-back": "nav-back",
        default: "none",
      }}
      exit={{
        "nav-forward": "nav-forward",
        "nav-back": "nav-back",
        default: "none",
      }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
