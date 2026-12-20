import React from "react";
import { useTranslation } from "react-i18next";
import { SettingsGroup } from "../../ui/SettingsGroup";
import { SectionHeading } from "../SectionHeading";
import { ShortcutInput } from "../ShortcutInput";
import { ShortcutActivationSetting } from "../ShortcutActivation";
import { HoldThreshold } from "../debug/HoldThreshold";
import { useSettings } from "../../../hooks/useSettings";
import { useOsType } from "../../../hooks/useOsType";
import { defaultShortcutLabel } from "../../../lib/utils/keyboard";

export const HotkeysSettings: React.FC = () => {
  const { t } = useTranslation();
  const osType = useOsType();
  const { getSetting } = useSettings();
  const activation = getSetting("shortcut_activation") ?? "hold_or_toggle";
  // Cancel relies on dynamic shortcut registration, which is unstable on Linux.
  const isLinux = osType === "linux";

  return (
    <div className="max-w-3xl w-full mx-auto space-y-6">
      <SectionHeading
        title={t("settings.sections.hotkeys")}
        description={t("settings.hotkeys.note", {
          shortcut: defaultShortcutLabel(osType),
        })}
      />

      <SettingsGroup title={t("settings.groups.hotkeys")}>
        <ShortcutInput shortcutId="transcribe" grouped={true} />
        <ShortcutActivationSetting descriptionMode="tooltip" grouped={true} />
        {activation === "hold_or_toggle" && (
          <HoldThreshold descriptionMode="tooltip" grouped={true} />
        )}
        {!isLinux && <ShortcutInput shortcutId="cancel" grouped={true} />}
      </SettingsGroup>
    </div>
  );
};
