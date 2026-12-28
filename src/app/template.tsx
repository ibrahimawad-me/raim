"use client";

import React from "react";

/**
 * Optical 160ms route settle wrapper (fade + 4px vertical settle,
 * automatically disabled under prefers-reduced-motion).
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="route-settle">{children}</div>;
}
