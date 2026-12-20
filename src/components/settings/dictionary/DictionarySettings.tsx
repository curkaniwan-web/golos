import React from "react";
import { useTranslation } from "react-i18next";
import { SettingsGroup } from "../../ui/SettingsGroup";
import { SettingContainer } from "../../ui/SettingContainer";
import { Button } from "../../ui/Button";
import { SectionHeading } from "../SectionHeading";
import { CustomWords } from "../CustomWords";
import { useSettings } from "../../../hooks/useSettings";
import { useSettingsStore } from "@/stores/settingsStore";

export const DictionarySettings: React.FC = () => {
  const { t } = useTranslation();
  const { getSetting, resetSetting, isUpdating } = useSettings();
  const defaultWords = useSettingsStore(
    (state) => state.defaultSettings?.custom_words ?? [],
  );
  const customWords = getSetting("custom_words") ?? [];

  // Order does not matter for the dictionary, so compare as sets.
  const current = [...customWords].sort();
  const defaults = [...defaultWords].sort();
  const isDefault =
    defaults.length > 0 &&
    current.length === defaults.length &&
    current.every((word, index) => word === defaults[index]);

  const resetDisabled =
    isDefault || defaults.length === 0 || isUpdating("custom_words");

  return (
    <div className="max-w-3xl w-full mx-auto space-y-6">
      <SectionHeading
        title={t("settings.sections.dictionary")}
        description={t("settings.dictionary.note")}
      />

      <SettingsGroup>
        <CustomWords descriptionMode="tooltip" grouped={true} />
        <SettingContainer
          title={t("settings.dictionary.reset.title")}
          description={t("settings.dictionary.reset.description")}
          descriptionMode="tooltip"
          grouped={true}
          disabled={resetDisabled}
        >
          <Button
            variant="secondary"
            size="md"
            onClick={() => resetSetting("custom_words")}
            disabled={resetDisabled}
          >
            {t("settings.dictionary.reset.button")}
          </Button>
        </SettingContainer>
      </SettingsGroup>
    </div>
  );
};
