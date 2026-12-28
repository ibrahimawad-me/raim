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
      className={`specular-card surface-card ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}
