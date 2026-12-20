import React from "react";
import { useTranslation } from "react-i18next";
import { Check } from "lucide-react";
import { SettingsGroup } from "../../ui/SettingsGroup";
import { SectionHeading } from "../SectionHeading";
import { UpdateChecksToggle } from "../UpdateChecksToggle";
import { AppDataDirectory } from "../AppDataDirectory";
import { LogDirectory } from "../debug/LogDirectory";

const LOCAL_POINTS = [
  "noCloud",
  "noTelemetry",
  "noScreen",
  "history",
  "updates",
  "models",
] as const;

export const PrivacySettings: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="max-w-3xl w-full mx-auto space-y-6">
      <SectionHeading title={t("settings.sections.privacy")} />

      <SettingsGroup title={t("settings.privacy.local.title")}>
        <div className="flex flex-col gap-3 px-4 py-3">
          <p className="text-sm leading-relaxed text-ink-2">
            {t("settings.privacy.local.description")}
          </p>
          <ul className="flex flex-col gap-2">
            {LOCAL_POINTS.map((point) => (
              <li key={point} className="flex items-start gap-2 text-sm">
                <Check
                  className="mt-0.5 h-4 w-4 shrink-0 text-logo-primary"
                  aria-hidden="true"
                />
                <span className="leading-relaxed">
                  {t(`settings.privacy.local.points.${point}`)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </SettingsGroup>

      <SettingsGroup title={t("settings.privacy.data.title")}>
        <UpdateChecksToggle
          descriptionMode="tooltip"
          grouped={true}
          label={t("settings.privacy.updateChecks.label")}
          description={t("settings.privacy.updateChecks.description")}
          lockedDescription={t(
            "settings.privacy.updateChecks.lockedDescription",
          )}
        />
        <AppDataDirectory descriptionMode="tooltip" grouped={true} />
        <LogDirectory grouped={true} />
      </SettingsGroup>
    </div>
  );
};
