/* eslint-disable i18next/no-literal-string -- brand wordmark; never translated */
import React from "react";
import GolosMark from "./GolosMark";

interface GolosTextLogoProps {
  /** Overall wordmark width in px; the mark and type scale together. */
  width?: number | string;
  className?: string;
}

/** The «Голос» lockup: mark + wordmark in the app's display face. */
const GolosTextLogo: React.FC<GolosTextLogoProps> = ({
  width = 120,
  className = "",
}) => {
  const numeric = typeof width === "number" ? width : parseFloat(width) || 120;
  const fontSize = Math.max(14, numeric * 0.255);
  return (
    <span
      className={`inline-flex select-none items-center gap-[0.28em] leading-none ${className}`}
      style={{ fontSize }}
      aria-label="Голос"
    >
      <GolosMark size={fontSize * 1.32} className="shrink-0" />
      <span
        className="font-display font-bold tracking-[-0.035em]"
        style={{ color: "var(--color-wordmark)" }}
      >
        Голос
      </span>
    </span>
  );
};

export default GolosTextLogo;
