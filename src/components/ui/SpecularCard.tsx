"use client";

import React, { useCallback, useRef } from "react";

interface SpecularCardProps extends React.HTMLAttributes<HTMLElement> {
  as?: "div" | "article" | "section";
  children: React.ReactNode;
}

export function SpecularCard({
  as = "div",
  className = "",
  onMouseMove,
  children,
  ...rest
}: SpecularCardProps) {
  const ref = useRef<HTMLElement | null>(null);

  const handleMouseMove = useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      const el = ref.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
        el.style.setProperty("--my", `${event.clientY - rect.top}px`);
      }
      onMouseMove?.(event);
    },
    [onMouseMove]
  );

  const Tag = as;

  return (
    <Tag
      ref={ref as never}
      onMouseMove={handleMouseMove}
      className={`specular-card surface-card ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}
