import React from "react";
import { useTranslation } from "react-i18next";
import { ToggleSwitch } from "../ui/ToggleSwitch";
import { useSettings } from "../../hooks/useSettings";

interface UpdateChecksToggleProps {
  descriptionMode?: "inline" | "tooltip";
  grouped?: boolean;
  /** Overrides for the default Debug wording (e.g. in Privacy). */
  label?: string;
  description?: string;
  lockedDescription?: string;
}

export const UpdateChecksToggle: React.FC<UpdateChecksToggleProps> = ({
  descriptionMode = "tooltip",
  grouped = false,
  label,
  description,
  lockedDescription,
}) => {
  const { t } = useTranslation();
  const { getSetting, updateSetting, isUpdating, updateChecksLocked } =
    useSettings();
  const updateChecksEnabled = getSetting("update_checks_enabled") ?? true;

  return (
    <ToggleSwitch
      checked={updateChecksLocked ? false : updateChecksEnabled}
      onChange={(enabled) => updateSetting("update_checks_enabled", enabled)}
      isUpdating={isUpdating("update_checks_enabled")}
      disabled={updateChecksLocked !== false}
      label={label ?? t("settings.debug.updateChecks.label")}
      description={
        updateChecksLocked
          ? (lockedDescription ??
            t("settings.debug.updateChecks.lockedDescription"))
          : (description ?? t("settings.debug.updateChecks.description"))
      }
      descriptionMode={descriptionMode}
      grouped={grouped}
    />
  );
};
