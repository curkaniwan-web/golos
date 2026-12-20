import React from "react";

interface SectionHeadingProps {
  title: string;
  /** Short explanation under the section name. */
  description?: string;
}

/** The page title at the top of a settings section. */
export const SectionHeading: React.FC<SectionHeadingProps> = ({
  title,
  description,
}) => (
  <div className="px-1">
    <h1 className="text-xl font-semibold">{title}</h1>
    {description && (
      <p className="mt-1 text-sm leading-relaxed text-ink-2">{description}</p>
    )}
  </div>
);
