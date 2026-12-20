import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { getVersion } from "@tauri-apps/api/app";
import { openUrl } from "@tauri-apps/plugin-opener";
import { SettingsGroup } from "../../ui/SettingsGroup";
import { SettingContainer } from "../../ui/SettingContainer";
import { Button } from "../../ui/Button";

/** The upstream project Голос is built on: Handy. Kept as attribution. */
const HANDY_REPO_URL = "https://github.com/cjpais/Handy";

export const AboutSettings: React.FC = () => {
  const { t } = useTranslation();
  const [version, setVersion] = useState("");

  useEffect(() => {
    const fetchVersion = async () => {
      try {
        const appVersion = await getVersion();
        setVersion(appVersion);
      } catch (error) {
        console.error("Failed to get app version:", error);
        setVersion("");
      }
    };

    fetchVersion();
  }, []);

  const handleOpenHandy = async () => {
    try {
      await openUrl(HANDY_REPO_URL);
    } catch (error) {
      console.error("Failed to open Handy link:", error);
    }
  };

  return (
    <div className="max-w-3xl w-full mx-auto space-y-6">
      <SettingsGroup title={t("settings.about.title")}>
        <div className="px-4 py-3">
          <p className="text-sm leading-relaxed text-ink-2">
            {t("settings.about.description")}
          </p>
        </div>

        <SettingContainer
          title={t("settings.about.version.title")}
          description={t("settings.about.version.description")}
          descriptionMode="tooltip"
          grouped={true}
        >
          {/* eslint-disable-next-line i18next/no-literal-string */}
          <span className="text-sm font-mono">v{version}</span>
        </SettingContainer>

        <SettingContainer
          title={t("settings.about.attribution.title")}
          description={t("settings.about.attribution.description")}
          descriptionMode="inline"
          grouped={true}
          layout="stacked"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="md" onClick={handleOpenHandy}>
              {t("settings.about.attribution.button")}
            </Button>
          </div>
        </SettingContainer>

        <SettingContainer
          title={t("settings.about.licenses.title")}
          description={t("settings.about.licenses.description")}
          descriptionMode="inline"
          grouped={true}
          layout="stacked"
        >
          <p className="text-sm leading-relaxed text-ink-3">
            {t("settings.about.licenses.details")}
          </p>
        </SettingContainer>
      </SettingsGroup>

      <SettingsGroup title={t("settings.about.acknowledgments.title")}>
        <SettingContainer
          title={t("settings.about.acknowledgments.ggml.title")}
          description={t("settings.about.acknowledgments.ggml.description")}
          descriptionMode="inline"
          grouped={true}
          layout="stacked"
        >
          <div className="text-sm leading-relaxed text-ink-3">
            {t("settings.about.acknowledgments.ggml.details")}
          </div>
        </SettingContainer>
      </SettingsGroup>
    </div>
  );
};
