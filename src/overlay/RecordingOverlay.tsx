import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import "./RecordingOverlay.css";
import { commands } from "@/bindings";
import type { Notice } from "@/bindings";
import { noticeDisplay } from "@/lib/notices";
import i18n, { syncLanguageFromSettings } from "@/i18n";

type OverlayState =
  | "recording"
  | "streaming"
  | "transcribing"
  | "processing"
  | "notice"
  | "live_notice";

const isNoticeState = (state: OverlayState) =>
  state === "notice" || state === "live_notice";

/** Five voice bars, mirroring the «Голос» mark. */
const BARS = 5;
const BAR_SOURCE = [1, 4, 7, 10, 13];

const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

const fmtTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/**
 * Floating «Голос» control panel. A compact, dark vertical card:
 * cancel on top, a live voice-level indicator in the middle, confirm at the
 * bottom. The window is a non-activating NSPanel, so clicking it does not
 * steal focus from the text field the user is dictating into. Dragging the
 * card moves the panel; the backend remembers where it was left.
 */
const RecordingOverlay: React.FC = () => {
  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);
  const [state, setState] = useState<OverlayState>("recording");
  const [captureReady, setCaptureReady] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [levels, setLevels] = useState<number[]>(Array(BARS).fill(0));
  const [elapsed, setElapsed] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [modelLoading, setModelLoading] = useState(false);

  const smoothedRef = useRef<number[]>(Array(16).fill(0));
  const startedAtRef = useRef<number>(0);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout>>();
  const confirmTimerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    let disposed = false;
    const unlisteners: Array<() => void> = [];

    const setup = async () => {
      const unlistenNotice = await listen<Notice>("overlay-notice", (event) => {
        clearTimeout(hideTimerRef.current);
        setNotice(event.payload);
      });

      const unlistenShow = await listen("show-overlay", async (event) => {
        const next = event.payload as OverlayState;
        clearTimeout(hideTimerRef.current);
        if (!isNoticeState(next)) setNotice(null);
        setConfirming(false);
        clearTimeout(confirmTimerRef.current);
        if (next === "recording" || next === "streaming") {
          setCaptureReady(false);
          setConfirming(false);
          smoothedRef.current = Array(16).fill(0);
          setLevels(Array(BARS).fill(0));
          setElapsed(0);
          startedAtRef.current = 0;
        }
        await syncLanguageFromSettings();
        setState(next);
        setIsVisible(true);
      });

      const unlistenHide = await listen("hide-overlay", () => {
        setIsVisible(false);
        setCaptureReady(false);
        setConfirming(false);
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = setTimeout(() => {
          setNotice(null);
        }, 260);
      });

      const unlistenReady = await listen("recording-ready", () => {
        startedAtRef.current = Date.now();
        setElapsed(0);
        setCaptureReady(true);
      });

      const unlistenLevel = await listen<number[]>("mic-level", (event) => {
        const incoming = event.payload as number[];
        const smoothed = smoothedRef.current.map((prev, i) => {
          const target = incoming[i] || 0;
          return prev * 0.62 + target * 0.38;
        });
        smoothedRef.current = smoothed;
        setLevels(BAR_SOURCE.map((index) => smoothed[index] ?? 0));
      });

      const unlistenModel = await listen<{ event_type?: string }>(
        "model-state-changed",
        (event) => {
          const type = event.payload?.event_type;
          if (type === "loading_started") setModelLoading(true);
          else if (type === "loading_completed" || type === "loading_failed")
            setModelLoading(false);
        },
      );

      if (disposed) {
        unlistenNotice();
        unlistenShow();
        unlistenHide();
        unlistenReady();
        unlistenLevel();
        unlistenModel();
        return;
      }
      unlisteners.push(
        unlistenNotice,
        unlistenShow,
        unlistenHide,
        unlistenReady,
        unlistenLevel,
        unlistenModel,
      );
    };

    void setup();
    return () => {
      disposed = true;
      for (const unlisten of unlisteners) unlisten();
      clearTimeout(hideTimerRef.current);
      clearTimeout(confirmTimerRef.current);
    };
  }, []);

  // The capture timer starts once real microphone samples are flowing.
  useEffect(() => {
    if (state !== "recording" && state !== "streaming") return;
    if (!isVisible || !captureReady) return;
    const started = startedAtRef.current || Date.now();
    startedAtRef.current = started;
    const tick = () => setElapsed((Date.now() - started) / 1000);
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [state, isVisible, captureReady]);

  // A confirm click that never turns into a state change must not leave the
  // button stuck: reset after a short grace period.
  useEffect(() => {
    if (!confirming) return;
    const id = setTimeout(() => setConfirming(false), 2200);
    return () => clearTimeout(id);
  }, [confirming]);

  const handleConfirm = () => {
    if (confirming) return;
    setConfirming(true);
    clearTimeout(confirmTimerRef.current);
    confirmTimerRef.current = setTimeout(() => setConfirming(false), 2200);
    void commands.confirmDictation();
  };

  const handleCancel = () => {
    void commands.cancelOperation();
  };

  const startDrag = (event: React.PointerEvent) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("button")) return;
    event.preventDefault();
    void getCurrentWindow().startDragging();
  };

  const shownNotice = notice && isNoticeState(state) ? notice : null;
  const noticeTitle = shownNotice
    ? t(noticeDisplay(shownNotice.code).title)
    : "";
  const noticeExplanation = shownNotice
    ? noticeDisplay(shownNotice.code).explanation?.(t) ?? shownNotice.detail
    : null;

  if (!isVisible && !shownNotice) return null;

  const isRecording = state === "recording" || state === "streaming";
  const isWorking = !isRecording && !isNoticeState(state);
  const workingLabel = modelLoading
    ? t("overlay.loadingModel")
    : state === "processing"
      ? t("overlay.processing")
      : t("overlay.transcribing");
  const hint = isRecording
    ? modelLoading
      ? t("overlay.loadingModel")
      : captureReady
        ? t("overlay.listening")
        : t("overlay.arming")
    : "";

  return (
    <div className="gv-stage">
      {shownNotice ? (
        <div
          className={`gv-notice level-${shownNotice.level} ${isVisible ? "in" : "out"}`}
          onPointerDown={startDrag}
          onClick={() => void commands.dismissOverlayNotice()}
          role="alert"
        >
          <div className="gv-notice-head">
            <span className="gv-notice-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 8v5M12 16.5v.2M10.3 4.9 3.2 17.2A2 2 0 0 0 4.9 20h14.2a2 2 0 0 0 1.7-2.8L13.7 4.9a2 2 0 0 0-3.4 0Z"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="gv-notice-title">{noticeTitle}</span>
          </div>
          {noticeExplanation && (
            <p className="gv-notice-text">{noticeExplanation}</p>
          )}
        </div>
      ) : (
        <div
          className={`gv-panel ${isVisible ? "in" : "out"} ${isWorking ? "working" : ""}`}
          onPointerDown={startDrag}
          role="dialog"
          aria-label={t("overlay.panelLabel")}
        >
          <div className="gv-top">
            <button
              type="button"
              className="gv-btn gv-cancel"
              aria-label={t("tray.cancel")}
              title={`${t("tray.cancel")} · Esc`}
              onClick={handleCancel}
              disabled={isWorking}
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M6.5 6.5l11 11M17.5 6.5l-11 11"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            <span className="gv-grip" aria-hidden="true" title={t("overlay.drag")}>
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
          </div>

          <div className="gv-center">
            {isWorking ? (
              <>
                <span className="gv-spinner" aria-hidden="true" />
                <span className="gv-working-label">{workingLabel}</span>
              </>
            ) : (
              <>
                <span className="gv-status">
                  <span className={`gv-dot ${captureReady ? "on" : ""}`} />
                  {hint}
                </span>
                <div
                  className={`gv-levels ${captureReady ? "live" : ""}`}
                  aria-hidden="true"
                >
                  {levels.map((value, i) => {
                    const height = captureReady
                      ? clamp(8 + Math.pow(clamp(value, 0, 1), 0.62) * 64, 8, 72)
                      : 8 + (i === 2 ? 8 : i === 1 || i === 3 ? 3 : 0);
                    return (
                      <i
                        key={i}
                        style={{ height: `${height}px` }}
                        className={i === 2 ? "mid" : ""}
                      />
                    );
                  })}
                </div>
                <span className="gv-timer" aria-live="off">
                  {fmtTime(elapsed)}
                </span>
              </>
            )}
          </div>

          <div className="gv-bottom">
            {!isWorking ? (
              <button
                type="button"
                className={`gv-btn gv-confirm ${confirming ? "pending" : ""}`}
                aria-label={t("overlay.confirm")}
                title={t("overlay.confirm")}
                onClick={handleConfirm}
                disabled={confirming || !captureReady}
              >
                {confirming ? (
                  <span className="gv-spinner small" aria-hidden="true" />
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M5.5 12.6l4.2 4.2 8.8-9.4"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>
            ) : (
              <span className="gv-brand-dot" aria-hidden="true" />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default RecordingOverlay;
