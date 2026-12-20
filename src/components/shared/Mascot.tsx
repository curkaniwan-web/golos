import React from "react";
import GolosMark from "../icons/GolosMark";

interface MascotProps {
  /** Height in px. */
  size: number;
  /** Wave once on arrival, or high-five (re-key it to play again). */
  animation?: "wave" | "slap" | null;
}

/** «Голос» brand mark in the onboarding's illustration slot. */
export const Mascot: React.FC<MascotProps> = ({ size, animation = null }) => (
  <span
    style={{ width: size, height: size }}
    className={`relative block origin-[50%_90%] select-none ${animation === "wave" ? "animate-wave" : animation === "slap" ? "animate-slap" : ""}`}
  >
    <GolosMark size={size} className="drop-shadow-[0_6px_14px_rgba(20,184,166,0.35)]" />
  </span>
);
