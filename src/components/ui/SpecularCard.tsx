"use client";

import React from "react";

interface SpecularCardProps extends React.HTMLAttributes<HTMLElement> {
  as?: "div" | "article" | "section";
  children: React.ReactNode;
}

export function SpecularCard({
  as = "div",
  className = "",
  children,
  ...rest
}: SpecularCardProps) {
  const Tag = as;

  return (
    <Tag
      data-spotlight="true"
      className={`specular-card surface-card ${className}`}
      {...rest}
    >
      <span aria-hidden="true" className="spotlight-sheen" />
      {children}
    </Tag>
  );
}
