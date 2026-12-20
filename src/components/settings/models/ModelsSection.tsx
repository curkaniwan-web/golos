import React from "react";
import { useTranslation } from "react-i18next";
import { SettingsGroup } from "../../ui/SettingsGroup";
import { ModelsSettings } from "./ModelsSettings";
import { PreferredLanguages } from "../PreferredLanguages";
import { VoiceActivityDetection } from "../VoiceActivityDetection";
import { LongFormChunking } from "../LongFormChunking";
import { FillerWordRemoval } from "../FillerWordRemoval";
import { ChineseScriptSetting } from "../ChineseScript";
import { useSettings } from "../../../hooks/useSettings";
import { isChinese } from "@/lib/utils/languageSuggestions";

export const ModelsSection: React.FC = () => {
  const { t } = useTranslation();
  const { getSetting } = useSettings();
  // Only for Chinese speakers, or anyone who already picked a script.
  const speaksChinese =
    (getSetting("spoken_languages") ?? []).some(isChinese) ||
    (getSetting("chinese_script") ?? "as_transcribed") !== "as_transcribed";

  return (
    <div className="max-w-3xl w-full mx-auto space-y-6">
      {/* The model table scrolls inside its own fixed-height panel. */}
      <div className="flex h-[380px] flex-col">
        <ModelsSettings description={t("settings.models.intro")} />
      </div>

      <SettingsGroup title={t("settings.groups.recognition")}>
        <PreferredLanguages descriptionMode="tooltip" grouped={true} />
        <VoiceActivityDetection descriptionMode="tooltip" grouped={true} />
        <LongFormChunking descriptionMode="tooltip" grouped={true} />
        <FillerWordRemoval descriptionMode="tooltip" grouped={true} />
        {speaksChinese && (
          <ChineseScriptSetting descriptionMode="tooltip" grouped={true} />
        )}
      </SettingsGroup>
    </div>
  );
};
