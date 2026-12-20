import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Trash2 } from "lucide-react";
import { SettingsGroup } from "../../ui/SettingsGroup";
import { SettingContainer } from "../../ui/SettingContainer";
import { ToggleSwitch } from "../../ui/ToggleSwitch";
import { Button } from "../../ui/Button";
import { Dialog } from "../../ui/Dialog";
import { SectionHeading } from "../SectionHeading";
import { HistoryLimit } from "../HistoryLimit";
import { RecordingRetentionPeriodSelector } from "../RecordingRetentionPeriod";
import { HistorySettings } from "./HistorySettings";
import { useSettings } from "../../../hooks/useSettings";
import { commands } from "@/bindings";
import { notify } from "@/stores/noticeStore";

export const HistorySection: React.FC = () => {
  const { t } = useTranslation();
  const { getSetting, updateSetting, isUpdating } = useSettings();
  const historyEnabled = getSetting("history_enabled") ?? true;
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  // Remounts the list after entries are deleted, so it reloads from the backend.
  const [refreshKey, setRefreshKey] = useState(0);

  const handleToggle = async (enabled: boolean) => {
    await updateSetting("history_enabled", enabled);
    // Turning history off deletes every entry and recording on the backend.
    setRefreshKey((key) => key + 1);
  };

  const handleClear = async () => {
    setClearing(true);
    try {
      const result = await commands.clearHistory();
      if (result.status === "error") {
        notify({ title: t("settings.history.clear.failed") });
      }
    } catch (error) {
      console.error("Failed to clear history:", error);
      notify({ title: t("settings.history.clear.failed") });
    } finally {
      setClearing(false);
      setConfirmingClear(false);
      setRefreshKey((key) => key + 1);
    }
  };

  return (
    <div className="max-w-3xl w-full mx-auto space-y-6">
      <SectionHeading title={t("settings.sections.history")} />

      <SettingsGroup title={t("settings.groups.history")}>
        <ToggleSwitch
          checked={historyEnabled}
          onChange={handleToggle}
          isUpdating={isUpdating("history_enabled")}
          label={t("settings.history.saveHistory.label")}
          description={t("settings.history.saveHistory.description")}
          descriptionMode="tooltip"
          grouped={true}
        />
        <SettingContainer
          title={t("settings.history.clear.title")}
          description={t("settings.history.clear.description")}
          descriptionMode="tooltip"
          grouped={true}
        >
          <Button
            variant="danger"
            size="md"
            onClick={() => setConfirmingClear(true)}
            disabled={
              !historyEnabled || isUpdating("history_enabled") || clearing
            }
            className="flex items-center gap-2"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            {t("settings.history.clear.button")}
          </Button>
        </SettingContainer>
        <HistoryLimit
          descriptionMode="tooltip"
          grouped={true}
          disabled={!historyEnabled}
        />
        <RecordingRetentionPeriodSelector
          descriptionMode="tooltip"
          grouped={true}
          disabled={!historyEnabled}
        />
      </SettingsGroup>

      <HistorySettings key={refreshKey} />

      <Dialog
        open={confirmingClear}
        title={t("settings.history.clear.title")}
        closeLabel={t("common.close")}
        onOpenChange={(open) => {
          if (!open && !clearing) setConfirmingClear(false);
        }}
        footer={
          <>
            <Button
              variant="secondary"
              size="md"
              onClick={() => setConfirmingClear(false)}
              disabled={clearing}
            >
              {t("common.cancel")}
            </Button>
            <Button
              variant="danger"
              size="md"
              onClick={handleClear}
              disabled={clearing}
            >
              {t("settings.history.clear.confirmButton")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-2 text-sm leading-relaxed">
          <p className="text-text">{t("settings.history.clear.confirm")}</p>
          <p className="text-ink-3">{t("settings.history.clear.details")}</p>
        </div>
      </Dialog>
    </div>
  );
};
