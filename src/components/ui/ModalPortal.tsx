"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";

let activePortalCount = 0;
let previousOverflow = "";

interface ModalPortalProps {
  children: React.ReactNode;
  lockScroll?: boolean;
}

/**
 * Hydration-safe portal mounting modals directly onto document.body so parent
 * transforms, route transitions, or backdrop-filters can never displace
 * `position: fixed` overlays. Includes reference-counted body scroll lock.
 */
export function ModalPortal({ children, lockScroll = true }: ModalPortalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !lockScroll) return;
    if (activePortalCount === 0) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    activePortalCount += 1;

    return () => {
      activePortalCount = Math.max(0, activePortalCount - 1);
      if (activePortalCount === 0) {
        document.body.style.overflow = previousOverflow;
      }
    };
  }, [mounted, lockScroll]);

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(children, document.body);
}
