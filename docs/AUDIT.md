# Аудит Handy 0.10.3 → «Голос»

**Область:** исходники `Handy/` (read-only), версия 0.10.3, macOS. Ссылки на файлы даны от корня воркспейса. `Golos/` — рабочая копия того же baseline; номера строк в ней могут сместиться после правок. Аудит статический: ключи локалей сверены скриптом, рекомендации моделей — прямым вызовом `@handy-computer/models` 0.5.0; рантайм-проверки (сборка, TCC, качество ASR/пунктуации) — задачи `task-1`/`task-3`.

**Легенда:** ✅ есть · 🟡 частично · ❌ нет.

## 1. Матрица «требование → состояние»

| # | Требование | Статус | Ключевые факты |
|---|---|---|---|
| 1 | Собственное имя и графика «Голос» | ❌ | Везде Handy: `tauri.conf.json:3,5`, `lib.rs:1023`, `tray.rs:615-622`, 36 строк в `ru/translation.json`, иконки/маскот/логотипы Handy |
| 2 | Полностью русский интерфейс | 🟡 | 672/672 ключа `ru`↔`en`, tray переведён; но 36 упоминаний Handy, разделы не по ТЗ, дефолтный язык = локаль ОС, англ. `Info.plist` и англ. detail ошибок |
| 3 | Разделы: Общие настройки, Горячие клавиши, Микрофон, Модель распознавания, История диктовок, Пользовательский словарь, Конфиденциальность | ❌ | Sidebar: Общие / История / Модели / Продвинутые / Постобработка / Отладка / О программе (`Sidebar.tsx:32-73`); нет «Горячих клавиш», «Микрофона», «Конфиденциальности»; «Пользовательский словарь» спрятан в Advanced (`AdvancedSettings.tsx:57`) |
| 4 | Настраиваемые горячие клавиши | ✅ | `ShortcutInput`, `shortcut/mod.rs`, `handy_keys.rs`; cancel binding `settings.rs:1000-1009` |
| 5 | Дефолт Control+Option+Space | ❌ | macOS default `option+space` (`settings.rs:962-963`); миграции для старых store нет |
| 6 | Два режима: удержание и нажатие-переключение | 🟡 | Три режима `Toggle/PushToTalk/HoldOrToggle`, дефолт `HoldOrToggle` (`settings.rs:173-186`); онбординг принудительно ставит `hold_or_toggle` (`OnboardingFlow.tsx:96-105`); RU-подписи «Автоматически/Удержание/Переключение» |
| 7 | Escape отменяет | 🟡 | Cancel binding работает только пока идёт запись (`shortcut/handler.rs:61-68`), регистрируется только на время записи (`actions.rs:679,707`); в transcribing/processing Escape не отменяет (кнопка X в оверлее — отменяет: `utils.rs:221-250`) |
| 8 | Вертикальная тёмная панель: отмена сверху, уровень по центру, подтверждение снизу | ❌ | Горизонтальная пилюля/панель; X справа (`RecordingOverlay.tsx:296-326,330-337,439-457`), тема следует системной (`RecordingOverlay.css` `--s-surface`), подтверждения нет; размеры 266×50 / 400×120 (`overlay.rs:51-56`) |
| 9 | Always-on-top, не крадёт фокус | ✅ | macOS NSPanel: `Status`, `no_activate`, nonactivating mask, `focusable(false)`, `can_join_all_spaces/full_screen_auxiliary` (`overlay.rs:494-513`); сохранить при редизайне |
| 10 | Перетаскивание с сохранением позиции | ❌ | Только `OverlayPosition::{Top,Bottom}` (`settings.rs:126-134`); drag/сохранения координат нет; позиция пересчитывается при каждом показе (`overlay.rs:550-594`) |
| 11 | Панель исчезает после вставки | ✅ | Скрытие после успешной вставки (`actions.rs:917-966`); notice заменяет пилюлю (`actions.rs:956-965`) — проверить с новой панелью |
| 12 | Словарь поправок, 19 засеянных терминов | ❌ | `custom_words: Vec::new()` (`settings.rs:1037`), нет сидинга/миграции; `CustomWords.tsx` — ручное добавление (лимит 50 символов) |
| 13 | Поправки терминов, не меняющие смысл | ❌/🟡 | Для обеих целевых моделей `supports_vocabulary=true` ⇒ детерминированная `apply_custom_words` **не запускается**, работает только prompt/phrase-bias (`managers/transcription.rs:1617-1623,1381,1724-1732`); fuzzy-путь только ASCII (`audio_toolkit/text.rs:58-64`) и с порогом 0.18 (`settings.rs:671-673`) |
| 14 | Модели: Parakeet V3 основная, Whisper Large v3 Turbo альтернатива | 🟡 | Обе есть в каталоге и `curated:true` (`catalog.json:588,1589`; `catalog/mod.rs:42-53`), но пакет рекомендаций для `["ru"]`/`["ru","en"]` выбирает GigaAM/Parakeet Ultra/Qwen3; онбординг берёт `pick` (`Model.tsx:99-100`, `catalog.ts:97-110`) |
| 15 | Русский приоритет, англ. термины в русской речи, автопунктуация | 🟡 | Parakeet V3: ru/en/uk, автодетект языка; `selected_language:"auto"` (`settings.rs:1033,619-621`); отдельной настройки пунктуации нет (на совести модели); онбординг подставляет `ru,en` (`system_languages.rs:91-107`) |
| 16 | Без перевода на английский | ✅ | `translate_to_english:false` (`settings.rs:1032`), `supports_translation:false` у обеих целевых моделей (`catalog.json` caps), тумблер скрыт; run plan передаёт translate только при capability |
| 17 | Фильтрация тишины/VAD, низкая задержка, полностью локально | 🟡 | `vad_enabled:true` (`settings.rs:638-640`), Silero VAD в ресурсах, filler removal `true` (`settings.rs:650-652`), chunking `true`; инференс локальный; но модели не в бандле (скачивание при онбординге), Parakeet/Whisper не streaming ⇒ Live-панель не используется; задержка не измерена |
| 18 | Без облачных моделей/API-ключей/телеметрии | 🟡 | Телеметрии нет (grep пуст); но в сборке есть cloud post-processing провайдеры (OpenAI, Anthropic, Groq… `settings.rs:731-838`) и поля API-ключей; по умолчанию off (`settings.rs:713-715`) |
| 19 | Локальная история с возможностью отключения | 🟡 | SQLite+WAV локально (`history.rs:103-117`); по умолчанию хранит последние 5 (`settings.rs:693-699`, `PreserveLimit`); отдельного тумблера «не сохранять» нет (обходной путь `history_limit=0`, но файл всё равно пишется); нет «очистить всё» |
| 20 | Удаление временного аудио | ❌/🟡 | WAV пишется до/во время транскрипции (`actions.rs:775-783`), по умолчанию остаётся; при отмене после сохранения WAV — возврат без удаления (`actions.rs:816-821,846-858`) ⇒ осиротевшие `recordings/handy-*.wav`; режима «удалять аудио после расшифровки» нет; `history.rs:435-465` сирот не подчищает |
| 21 | Только необходимые разрешения, без записи экрана | ✅ | Только микрофон + Accessibility (`usePermissions.ts`); entitlements только mic/audio-input; нет screen-capture ключей. `Info.plist:5-6` — текст разрешения на английском |
| 22 | Нет облачных запросов во время диктовки | 🟡 | Транскрипция локальна; но **проверка обновлений включена по умолчанию** (`settings.rs:607-609`, `UpdateChecker.tsx:50-64`) и стучится на `github.com/cjpais/Handy` (`tauri.conf.json:78-83`); post-processing off; скачивание моделей/детектора — по действию пользователя; ссылки About/доки открываются только по клику |
| 23 | Автозапуск | 🟡 | Есть, по умолчанию выключен (`settings.rs:603-605`); macOS 13+ `SMAppService`, ошибки только в лог (`autostart.rs:72-86`); `signingIdentity:"-"` (`tauri.conf.json:43`) ⇒ ненадёжно |
| 24 | Иконка в трее / menu bar | ✅ | `tray.rs`, `show_tray_icon` default `true`; меню локализуется из `tray.*` по `app_language` (`tray_i18n.rs:23-49`) — но иконки/тултип Handy |
| 25 | Вставка в активное приложение, без автоотправки | ✅/🟡 | macOS default CtrlV → Cmd+V, буфер восстанавливается (`input.rs:179-203`, `clipboard.rs:100-155`); `auto_submit:false` (`settings.rs:689-691`), но тумблер AutoSubmit доступен в Advanced и при включении шлёт Enter/Cmd+Enter (`AdvancedSettings.tsx`, `clipboard.rs:877-879,1006-1014`) — для гарантии «не отправлять» убрать/захардкодить |
| 26 | Лицензии/атрибуция | ❌ | Parakeet V3 — `cc-by-4.0` (`catalog.json:594`), Whisper Turbo — `mit` (`catalog.json:1597`), Handy — MIT (`LICENSE:3`), бренд-ассеты Handy запрещены (`README.md:533`); в About атрибуции моделей нет |

## 2. Русская локализация

**Что в порядке**
- 29 локалей; `ru` — приоритетный (12). `en`/`ru`: по 672 leaf-ключа, 0 missing / 0 extra; 17 совпадающих значений — имена собственные/плейсхолдеры.
- Tray-строки (`tray.*`) переведены полностью, меню трея берёт перевод по `settings.app_language` (`tray_i18n.rs:23-49`); `build.rs:268-360` генерирует tray-строки из локалей. Для новых пунктов меню достаточно `tray.*` в локалях.
- Язык интерфейса по умолчанию = локаль ОС (`settings.rs:717-721`); на macOS с русской локалью будет `ru`; i18n стартует с `en`, затем синхронизируется (`i18n/index.ts:88-125`). Для требования «полностью русский» лучше зафиксировать `ru`/`ru-RU` как дефолт и fallback.

**Бренд «Handy» в локали (заменить на «Голос» с падежами)**
- 36 leaf-строк в `ru/translation.json` (и столько же в `en`), в т.ч. проверенные по строкам: `:208` `onboarding.done.panel.name="Handy"`, `:333` `settings.general.shortcut.title="Ярлыки Handy"`, `:504` autostart, `:508-509` tray icon, `:589` custom words, `:746` update checks, `:875` about version, `:892` supportDevelopment, `:921` `whatsNew.title`, `:973` `appLanguage.description`; остальные — `onboarding.*` (migration/permissions/try/done/welcome), модели (`untestedNote`, `emptyYours`, `deleteAskActive`, `retiredNotice`, `rescan`), `settings.advanced.startHidden.needsTray`, `settings.debug.keyboardDiagnostic.*`, `whatsNew`, `errors.modelLoadFailed`, `errors.pasteBlockedElevated`, `theme.description`.
- Найти все: `grep -n "Handy\|handy" src/i18n/locales/ru/translation.json`.
- Род: «Голос» мужской, большинство фраз Handy→Голос работают без перестройки, но проверить «развитие Голоса», «в Голосе» (whatsNew), «Ярлыки Handy»→«Горячие клавиши», «Помогите нам продолжать развитие Голоса».

**Смысловые/терминологические правки RU**
- `sidebar.general` «Общие» → «Общие настройки»; `sidebar.advanced` «Продвинутые» → «Дополнительно»; `settings.debug.title` «Отлаживать» → «Отладка»; `sidebar.models` «Модели» → «Модель распознавания»; `sidebar.history` «История» → «История диктовок»; `sidebar.privacy` — новый «Конфиденциальность»; `sidebar.shortcuts` — новый «Горячие клавиши»; `sidebar.microphone` — новый «Микрофон».
- Активация: сейчас «Автоматически / Удержание / Переключение» — заменить на два понятных режима: «Удерживать для записи» и «Нажатие — начать/остановить».
- «Наложение» (`overlay.*`) → «Панель записи» (по желанию); «Ярлыки» → «Горячие клавиши/сочетания»; пример в `:854` `keyboardDiagnostic.running` содержит «Option+Space» — обновить на новую комбинацию.
- Условия добавления ключей: `bun scripts/check-translations.ts` требует паритета **во всех 29 локалях** (EN — эталон). Либо добавлять во все, либо сократить набор локалей до `en`+`ru` (+ нужные) до добавления ключей. `build.rs` терпим к отсутствию tray-ключей (сгенерирует пустые), но check-скрипт — нет.
- Английские остатки: `Info.plist:5-6` (`NSMicrophoneUsageDescription`); detail ошибок из Rust (например `actions.rs:1009 with_detail(err.to_string())`, `transcription.rs:743`) показывается в notice/оверлее как есть — частично английский; для строгого «полностью русский» маппить частые ошибки или не показывать detail.

## 3. Точные пробелы и минимальные изменения

### 3.1 Брендинг (P0)
- `src-tauri/tauri.conf.json`: `productName:3` → «Голос», `identifier:5` → собственный bundle id (не `com.pais.handy`), `icons:32-38` — свои, `signingIdentity:43` — Developer ID/подпись (см. риски), Linux-пути `:50,59`, Windows-подпись `:70`, updater `:78-83` удалить/заменить, `createUpdaterArtifacts:28`.
- Rust: `lib.rs:247` tray id (внутренний, по желанию), `lib.rs:1023` title → «Голос»; `tray.rs:615-622` тултип `Голос v…`; `tray.rs:216-237` имена `tray_*.png`/`handy.png`; `resources/` — свои иконки трея (monochrome template), звуки можно оставить/заменить; `src-tauri/icons/*` — свой icon set (в `brand/` уже есть golos-icon/icns).
- Frontend: `HandyTextLogo.tsx`, `HandyHand.tsx`, `HandyMascot.tsx`, `TrayIcon.tsx` + использования (`Sidebar.tsx:4-5,97`, `Welcome.tsx:5,97-98`, `FileDropOverlay.tsx:4,44`, `TryIt.tsx:634`); `index.html:6`, `src/overlay/index.html`; ссылки `AboutSettings.tsx:34,74` (donate/upstream repo), `SecureInputWarning.tsx:9-10`, `LinuxGuide.tsx:7`, `portableInstaller.ts:12`; `llm_client.rs:190,194` User-Agent (если оставлять post-processing).
- Метаданные: `package.json:2`, `src-tauri/Cargo.toml` (name/description/authors), README; **сохранить** `LICENSE` (MIT, © CJ Pais) и добавить NOTICE с атрибуцией Handy + моделей; бренд-ассеты Handy не использовать (`README.md:533`). Внутренние имена (`handy` crate/бинарь, события, `HandyPasteProvider`) можно не трогать — они не видны пользователю; смена crate/binary имени затронет сборку/тесты.
- `src-tauri/resources/default_settings.json` устарел (push_to_talk/alt+space) — обновить или удалить, чтобы не сбивал с толку.

### 3.2 Горячие клавиши (P0)
- `settings.rs:962-963`: macOS default → `"ctrl+option+space"`. Парсер HandyKeys поддерживает `ctrl`/`option` (`handy-keys-0.3.5/src/types/modifiers.rs:105-106`, `hotkey.rs:119-128`); Tauri-реализация тоже (`shortcut/tauri_impl.rs:48,174-188`). Default keyboard impl на macOS — HandyKeys (`settings.rs:241-248`).
- Старые store: поднять `CURRENT_SETTINGS_SCHEMA_VERSION` (3→4, `settings.rs:581`) и добавить в `apply_settings_migrations` (`:1216`) замену `bindings.transcribe.current_binding == "option+space"` → `ctrl+option+space` (не трогать пользовательские изменения).
- Режимы: оставить в UI два значения (`push_to_talk`, `toggle`); `hold_or_toggle` — только legacy-миграция в выбранный дефолт (явно выбрать; в ТЗ дефолт режима не задан). Убрать принудительную установку `hold_or_toggle` в `OnboardingFlow.tsx:96-105`; обновить подписи/описания в `ShortcutActivation.tsx`; демо/онбординг сейчас учат «hold and tap» — синхронизировать с выбранным режимом.
- Escape: в `shortcut/handler.rs:61-68` снять гейт `audio_manager.is_recording()` и регистрировать cancel binding на всю активную сессию (запись + transcribing + processing), либо обрабатывать Escape в coordinator; `cancel_current_operation` уже умеет отменять всё (`utils.rs:221-250`). Проверить, что idle-Escape ничего не делает. Учесть Secure Input (есть баннер `SecureInputWarning`).

### 3.3 Оверлей (P0, основная переделка UI)
- `src/overlay/RecordingOverlay.tsx` + `RecordingOverlay.css`: заменить горизонтальную пилюлю на вертикальную тёмную панель (свои тёмные токены, не `--s-surface`/тему; акцент — свой бренд). Структура: сверху кнопка отмены, по центру динамический индикатор уровня (уровни уже приходят событием `mic-level`, `overlay.rs:824-860`), снизу кнопка подтверждения. Кнопку отмены сохранить и в рабочих состояниях (сейчас `workingRow(..., true)` — `RecordingOverlay.tsx:419-425,453`).
- Размеры/позиция: `overlay.rs:51-56` (266×50, 400×120), `calculate_overlay_position` (`:268-300`), offsets (`:91-99`), пересчёт в `show_overlay_state_on_main` (`:550-594`). Для вертикальной панели задать новые размеры.
- Подтверждение: новой Tauri-команды нет (`commands/mod.rs:13-17` только `cancel_operation`). Добавить `confirm_recording`, который останавливает **только активную запись** через координатор. Не использовать `send_external_input` напрямую (`transcription_coordinator.rs:677-688` — всегда Toggle press, может запустить новую запись при повторном клике); добавить метод `request_stop()`/`Effect::Stop`, тот же путь, что release хоткея (`handler.rs:37-46`, `send_input`). Кнопка подтверждения имеет смысл только в состоянии записи.
- Drag & persisted position: добавить в настройки `overlay_position_x/y: Option<f64>` (или `OverlayPosition::Custom`); в `overlay.rs` при показе использовать сохранённые координаты с клампом в границы текущего монитора; сохранять по окончании drag; после смены разрешения/монитора валидировать. Drag реализовать на pointer-событиях/`startDragging` — проверить, что non-activating NSPanel не получает фокус и кнопки кликаются (сохранить `no_activate`, `focusable(false)`, `StyleMask::nonactivating_panel`, `overlay.rs:494-513`).
- После вставки скрытие уже есть (`actions.rs:956-966`); новые состояния панели должны корректно сбрасываться (state-события `show-overlay`/`hide-overlay`).

### 3.4 Словарь (P0/P1)
- Сидинг: в `get_default_settings` заменить `custom_words: Vec::new()` (`settings.rs:1037`) на 19 терминов из ТЗ в заданном порядке; в миграции (schema v4) добавлять отсутствующие seed-слова к существующему списку, сохраняя порядок и пользовательские слова, не дублировать (сравнение точное). Учесть `#[serde(default)]` у существующих store — без миграции словарь останется пустым.
- Важно про механику: для Parakeet V3 и Whisper Turbo `supports_vocabulary=true` (`managers/transcription.rs:1617-1623`), поэтому `apply_custom_words` не вызывается (`:1724-1732`) — слова идут только как decode-bias (Parakeet PhraseBoost с бонусом логитов в `transcribe-cpp-sys-0.6.0/src/arch/parakeet/model.cpp:922-1011`; Whisper context-prompt `<|startofprev|>` с бюджетом, лишние термины с конца отбрасываются — `arch/whisper/model.cpp`, `transcribe-prompting.cpp`). Т.е. «словарь исправлений» в строгом смысле не работает; гарантии точной формы/капитализации нет.
- `echoes_vocabulary` (`transcription.rs:1227-1230,1628-1655`) страхует от эха промпта, но не от ложных вставок терминов.
- Рекомендация: (1) оставить prompt-bias как основной механизм; (2) если нужна именно детерминированная поправка — добавить **консервативный** пост-проход только по явному whitelist однозначных вариантов (например, «ГитХаб»→GitHub, «ТайпСкрипт»→TypeScript, «Пайн Скрипт»→Pine Script, «ТрейдингВью»→TradingView), с сохранением регистра/пунктуации; (3) **не** включать fuzzy-коррекцию для seed-слов: она только для A–Z/цифр (`text.rs:58-64`), кириллица («Лига Роботов») не исправляется вовсе, а порог 0.18/Soundex может менять обычные слова и смысл; (4) не делать наивных фонетических замен вроде «кодекс»→Codex, «питон»→Python — это ломает смысл; (5) тесты с ложноположительными фразами («уголовный кодекс», «питон в зоопарке») и с каждым из 19 терминов.
- UI: `CustomWords.tsx` и описание в `ru:589` говорят про fuzzy A–Z — привести текст в соответствие с фактическим поведением.

### 3.5 Модели (P0)
- Обе модели уже в каталоге: Parakeet V3 `catalog.json:588-630` (repo `handy-computer/parakeet-tdt-0.6b-v3-gguf`, rev `85ac09ea…`, Q8_0 739 508 576 B, sha256 `5859f779…`), Whisper Turbo `catalog.json:1589+` (repo `handy-computer/whisper-large-v3-turbo-gguf`, rev `18ada752…`, Q8_0 886 381 728 B, sha256 `257aa7ec…`).
- ID модели в настройках — **не catalog id**, а registry id `"{repo}/{default_filename}"` (`catalog/mod.rs:257-301`):
  - `handy-computer/parakeet-tdt-0.6b-v3-gguf/parakeet-tdt-0.6b-v3-Q8_0.gguf`
  - `handy-computer/whisper-large-v3-turbo-gguf/whisper-large-v3-turbo-Q8_0.gguf`
  Если засидить `selected_model` catalog-id, `auto_select_model_if_needed` очистит выбор (`model.rs:1466-1473`). Не путать.
- Рекомендации: `picksFor` (`src/lib/models/catalog.ts:97-110`) берёт `catalog.recommend(languages)` из `@handy-computer/models`; для `["ru"]` это GigaAM v3, для `["ru","en"]` — Parakeet Ultra/Qwen3, для `["ru","en","uk"]` — Parakeet Ultra; Parakeet V3 и Whisper Turbo не выбираются. Онбординг: `useOnboardingModels.ts:13-15` + `Model.tsx:99-100`; языки по умолчанию из ОС + `en` (`system_languages.rs:91-107`, `onboardingStore.ts:64`).
- Минимально: переопределить рекомендации для русского (например, в `picksFor`/`useModelCatalog` подставить Parakeet V3 как `pick` при `ru` в языках, Whisper Turbo — как альтернативу/`accurate`); в онбординге предвыбирать Parakeet V3; обновить `HANDY_RANKING` (`catalog/mod.rs:38-53`, `parakeet-tdt-0.6b-v3` recommended=false, строка 49) при необходимости. Не менять сам каталог-пакет без нужды.
- Онбординг/языки: `spoken_languages` по умолчанию `["ru","en"]` на русской ОС (уже так); `selected_language: "auto"` — Parakeet TDT v3 языконезависим (языковой hint поддерживают только prompt-conditioned варианты), поэтому «русский приоритет» задаётся выбором модели и языков, а не `selected_language`; для Whisper `auto` тоже подходит. Проверить на `task-3` качество смешанной русско-английской речи и автопунктуацию.
- Live-режим: у обеих моделей `capabilities.streaming:false`, поэтому `OverlayStyle::Live` на деле показывает компактную панель (`actions.rs:604-605`); Live-панель с транскриптом не нужна.

### 3.6 Приватность и сеть (P0)
- Телеметрии/аналитики нет (проверено grep по `src`/`src-tauri/src`; сетевые крейты только в `managers/model*` и `llm_client.rs`).
- **Апдейтер:** `update_checks_enabled` default `true` (`settings.rs:607-609,1021`), `UpdateChecker` авто-проверяет при старте (`UpdateChecker.tsx:50-64`), endpoint — upstream GitHub `cjpais/Handy` (`tauri.conf.json:78-83`), capability `updater:default` (`capabilities/default.json:10`), пункт трея «Проверить обновления». Обязательно: default `false` + удалить/заменить endpoint и pubkey (иначе апдейт может прилететь от чужого релиза), убрать capability/пункт трея, `portableInstaller.ts:12`; `whats_new_on_update` тоже учесть (default true, `settings.rs:611-613`).
- **Post-processing:** default off (`settings.rs:713-715`), но cloud-провайдеры и API-ключи в сборке; ключи хранятся в `settings_store.json` открытым текстом. Для требования «без облачных моделей/API-ключей» — скрыть/удалить раздел и провайдеров из UI (или жёстко выключить), оставить только локальные пути; `llm_client.rs:190,194` User-Agent upstream — убрать/заменить, если код остаётся.
- **Сеть во время диктовки:** транскрипция локальна; проверка обновлений — при старте; post-processing — только если включён; скачивание моделей — по действию пользователя (HF `hf_hub` + зеркало `https://blob.handy.computer`, `catalog/mod.rs:36`); языковой детектор по умолчанию `WhenNeeded`, но для целевых моделей с `language_detection:true` не нужен. Внешние ссылки (`About`, `SecureInputWarning`, `LinuxGuide`) открываются по клику. Отдельный `external_script` paste-метод — только если выбран в Advanced (по умолчанию CtrlV).
- **Разрешения:** только Accessibility + микрофон (`usePermissions.ts`), `Entitlements.plist` — mic/audio-input, `Info.plist` — только микрофон. Screen Recording не запрашивается; ничего добавлять не нужно. Перевести `Info.plist:5-6` на русский (например, «Голос» записывает речь, чтобы расшифровать её локально на этом Mac).
- **`tauri.conf.json:16` CSP null / assetProtocol scope `**`** — не приватность напрямую, но стоит ужесточить при ребрендинге.

### 3.7 История и аудио (P1)
- WAV пишется всегда при непустой записи (`actions.rs:775-783`), даже если пользователь хочет «без истории»; затем `save_entry` (`:860-870`). При отмене на `:816-821,846-858` — WAV остаётся сиротой; `cleanup_old_entries`/`delete_entries_and_files` (`history.rs:435-483`) работают только по записям БД. `history_limit=0` удаляет записи после сохранения (`cleanup_by_count`, `history.rs:485-513`), но файл на диске уже создан, а сироты не чистятся.
- Минимальные изменения: (1) настройка «Сохранять историю» (или «Хранить текст»), при выключенной — не писать WAV/БД (или писать только текст, без аудио); (2) настройка/дефолт «Удалять аудио после расшифровки/вставки» — после успешной вставки удалять WAV (оставляя текстовую запись с `file_name=""` или удаляя файл и помечая запись), по умолчанию включить; (3) при отмене/ошибке удалять уже созданный WAV; (4) периодическая чистка осиротевших `recordings/*.wav`; (5) явная кнопка «Очистить историю и записи» в разделе «Конфиденциальность».
- UI-несоответствие: `RecordingRetentionPeriod.tsx:19` fallback `"never"` при дефолте backend `PreserveLimit`; `history.rs:435-453` для `PreserveLimit` чистит только по `history_limit`. `HistoryLimit.tsx` min 0, но подпись не объясняет «0 = отключить».
- В `History` отдельные записи удаляются (`commands/history.rs:51`); «удалить всё» нет.

### 3.8 Автозапуск, трей, вставка (P1)
- Автозапуск: default false (`settings.rs:603-605`), `SMAppService` ошибки только `log::warn!` (`autostart.rs:72-86`). При ad-hoc подписи не работает; включить в онбординг/по умолчанию имеет смысл только после подписи Developer ID. Либо показывать ошибку пользователю.
- Трей: функционален; иконки/тултип заменить; проверить, что пункт «Проверить обновления» исчезает при `update_checks_enabled=false`. `show_tray_icon` default `true` (`settings.rs:723-725`).
- Вставка: Cmd+V в активное приложение, буфер восстанавливается; для «не отправлять» убрать `AutoSubmit` из `AdvancedSettings` или захардкодить `should_send_auto_submit=false`; `auto_submit` default остаётся false. Проверить вставку в Codex/ChatGPT/Notes/Terminal (в Terminal может мешать Secure Keyboard Entry — только для глобальных хоткеев).

### 3.9 Разделы и русский UI (P1)
- Перестроить `SECTIONS_CONFIG` (`Sidebar.tsx:32-73`) и контент под 7 разделов ТЗ + «О программе»:
  1. **Общие настройки** — `GeneralSettings` (язык интерфейса, тема, start hidden, трей, автозапуск, стиль/позиция оверлея).
  2. **Горячие клавиши** — `ShortcutInput` transcribe/cancel, выбор режима (2 режима), подсказки.
  3. **Микрофон** — `MicrophoneSelector`, `ChannelSelector`, `MuteWhileRecording`, `AudioFeedback`, `OutputDeviceSelector`, `VolumeSlider` (из `GeneralSettings` → «Звук»).
  4. **Модель распознавания** — модели/выбор, Parakeet V3 primary, Whisper Turbo alt, VAD/chunking/язык (из Models + Advanced).
  5. **История диктовок** — `HistorySettings`/History page + лимит/режим хранения/удаление аудио.
  6. **Пользовательский словарь** — `CustomWords` (с засеянными терминами) + описание.
  7. **Конфиденциальность** — новый экран: заявление «локально, без облака и телеметрии», тумблер истории, удаление аудио/очистка, тумблер проверки обновлений (off), отсутствие облачной постобработки, ссылки на разрешения/папку данных.
- Existing Advanced/Debug/Post-processing свернуть (или оставить под «Дополнительно» для разработчиков, скрыв по умолчанию). Язык по умолчанию — `ru` (или как минимум русский на русской ОС + fallback ru).
- Ключи локалей: добавить `sidebar.shortcuts`, `sidebar.microphone`, `sidebar.dictionary`, `sidebar.privacy`, `settings.privacy.*`, режимы активации, подписи истории/словаря; переименовать существующие. Синхронизировать все локали или сократить их набор до `en`+`ru` перед добавлением.

## 4. Жёстко зашитый бренд/ассеты/ID — чек-лист

| Место | Что заменить |
|---|---|
| `src-tauri/tauri.conf.json:3,5` | `productName` → «Голос», `identifier` → собственный (напр. `ru.golos.app`) |
| `src-tauri/tauri.conf.json:32-38` | свои `icons/*` (icon.icns, png, ico, StoreLogo, Square*) |
| `src-tauri/tauri.conf.json:43,50,59,70` | Developer ID вместо `"-"`; Linux `/usr/lib/Handy`; Windows signing-команда |
| `src-tauri/tauri.conf.json:28,78-83` | updater: удалить или свои endpoint/pubkey |
| `src-tauri/src/lib.rs:247,1023` | tray id `"handy"` (опционально), заголовок окна «Голос» |
| `src-tauri/src/tray.rs:615-622` | тултип `Handy v…` → «Голос v…» |
| `src-tauri/src/tray.rs:216-237`; `resources/*.png` | имена/графика tray_idle/recording/transcribing, `handy.png`, `handy_warning.png` → свои |
| `src-tauri/icons/*` | все иконки приложения (сейчас Handy) |
| `src/components/icons/HandyTextLogo.tsx`, `HandyHand.tsx`, `HandyMascot.tsx`; `TrayIcon.tsx` | свои SVG/логотип/маскот/иконка трея; использования в `Sidebar.tsx:4-5,37,97`, `Welcome.tsx:5,97-98`, `FileDropOverlay.tsx:4,44`, `Mascot.tsx`, `TryIt.tsx:634` |
| `index.html:6`; `src/overlay/index.html` | `<title>handy</title>` → «Голос»; заголовок оверлея |
| `src/i18n/locales/ru/translation.json` (36 строк) и `en/translation.json` (36) | «Handy» → «Голос»/падежи; `onboarding.done.panel.name`, `whatsNew.title`, `shortcut.title` и др. |
| `src/components/settings/about/AboutSettings.tsx:34,74` | donate/upstream GitHub → свои ссылки (или убрать) |
| `SecureInputWarning.tsx:9-10`, `LinuxGuide.tsx:7`, `portableInstaller.ts:12` | ссылки на `handy.computer/docs`, `github.com/cjpais/Handy` → свои/локальные |
| `src-tauri/Info.plist:5-6` | русский текст `NSMicrophoneUsageDescription` |
| `package.json:2`; `src-tauri/Cargo.toml` (name/description/authors) | свои метаданные; `README`, `LICENSE` (сохранить MIT-уведомление), `NOTICE` для моделей |
| `src-tauri/src/catalog/mod.rs:36`; `managers/model*.rs` | зеркало `blob.handy.computer`/HF-репозитории `handy-computer` — если публикуете свои модели/зеркало; иначе оставить с атрибуцией |
| `src-tauri/src/llm_client.rs:190,194` | `github.com/cjpais/Handy` User-Agent — если post-processing остаётся |
| `src-tauri/src/resources/default_settings.json` | устаревшие `push_to_talk`/`alt+space` — обновить/удалить |
| `src/components/update-checker/*`, `capabilities/default.json:10` | апдейтер Handy — удалить/перенастроить на свой релиз |

## 5. Риски и «тихие» отказы

1. **TCC/Accessibility и микрофон после ребрендинга.** Смена `productName`/`identifier`/подписи создаёт для macOS новое приложение: старые разрешения Handy не переносятся, пользователь заново выдаёт Accessibility и Microphone. При ad-hoc `signingIdentity:"-"` (`tauri.conf.json:43`) CDHash меняется при каждой пересборке → TCC сбрасывается, `SMAppService` автозапуск падает (ошибка только в лог, `autostart.rs:72-86`). Нужен стабильный Developer ID + notarization или явное предупреждение в онбординге/доках.
2. **Апдейтер тянет upstream.** При `update_checks_enabled:true` по умолчанию и endpoint/pubkey Handy приложение на старте обращается к GitHub `cjpais/Handy`; это и сетевой запрос (нарушение приватности), и риск подмены/несовместимого обновления. Убрать до релиза; `HANDY_DISABLE_UPDATER` — только рантайм-переменная.
3. **Лицензии и атрибуция.** Код Handy — MIT (сохранить copyright), но имя/лого/иконки Handy не открыты (`README.md:533`) — использовать только свои ассеты. Parakeet V3 — CC-BY-4.0 (требует attribution), Whisper Turbo — MIT; добавить раздел «Лицензии и атрибуция» в About/NOTICE. Скачивание весов с `handy-computer/*` на HF/`blob.handy.computer` — внешняя зависимость на первом запуске; для полностью офлайн-поставки предусмотреть предзагрузку/своё зеркало. Модели большие: 739 МБ + 886 МБ (Q8_0); onnx/др. лицензии зависимостей проверить.
4. **Тихие ошибки выбора модели.** Если засидить `selected_model` catalog-id или модель не скачана — выбор молча очищается (`model.rs:1466-1473`). Если `onboarding_completed:false` — авто-выбор не срабатывает (`:1479-1482`). Без сети онбординг/загрузка модели не пройдут; при смене bundle id старые данные (`settings_store.json`, `history.db`, `recordings/`) не подхватятся — новая чистая установка.
5. **Словарь и смысл.** Prompt-bias не гарантирует точную форму; fuzzy-коррекция с порогом 0.18/Soundex на ASCII-словах может портить обычную речь и менять смысл; кириллица fuzzy не поддерживается; Whisper обрезает термины, не влезшие в prompt-бюджет; Parakeet PhraseBoost может ложно «подсказывать» термины. Без миграции schema v4 у существующих установок `custom_words` останется пустым (`#[serde(default)]`). Не добавлять наивные фонетические замены (кодекс/питон).
6. **Оверлей.** Неактивирующая NSPanel + drag/клики: легко потерять фокус-модель или получить панель, которая не таскается/не нажимается; после редизайна проверить `no_activate`/`focusable(false)`/`nonactivating_panel` и клики по кнопкам. Позиция должна пересчитываться/клампиться, иначе после смены монитора панель окажется за экраном. Скрытие после вставки/ошибок/отмены проверить для всех веток.
7. **Escape/хоткеи.** Cancel ограничен фазой записи; Secure Input (терминал/пароли) блокирует глобальные хоткеи — есть только баннер. Дефолт `option+space` мог быть уже сохранён в `settings_store.json`; без миграции новый дефолт не применится. `ctrl+option+space` валиден для обоих backend'ов, но проверить на живой системе (конфликт с системными сочетаниями).
8. **История/аудио.** Отмены и ошибки оставляют WAV-сироты; `history_limit=0` не отменяет запись файла; `Never` в UI значит «никогда не удалять», а не «не хранить» — путаница; очистка по времени удаляет и записи, и файлы. При «удалять аудио после расшифровки» история теряет возможность повторного прослушивания/ретранскрипции — зафиксировать осознанно.
9. **Русский UI.** Дефолт языка — локаль ОС (`settings.rs:717-721`); на нерусской macOS интерфейс и трей будут английскими. Часть detail ошибок из Rust остаётся на английском. Добавление ключей только в `ru/en` ломает `check-translations.ts` (29 локалей). 36 строк с Handy нужно заменить грамматически корректно. `Info.plist` mic-текст на английском.
10. **Облачная постобработка.** Даже выключенная по умолчанию, она присутствует в UI/сборке, хранит API-ключи в plaintext и при включении отправляет транскрипт в облако. Для требования «без облачных моделей/ключей» недостаточно default off — убрать/скрыть.
11. **Автозапуск.** По умолчанию off; на ad-hoc/неподписанной сборке `SMAppService` может не зарегистрироваться без сообщения пользователю. Если требование подразумевает включённый автозапуск «из коробки» — сначала решить вопрос подписи, иначе будет тихий отказ.
12. **Auto-submit.** Дефолт безопасен (false), но пользователь может включить отправку Enter/Cmd+Enter; для инварианта «никогда не отправлять» убрать настройку/UI или захардкодить false.

## 6. Приоритетный план минимальных правок

- **P0 (без этого требования не выполнены):** брендинг + bundle id + свои ассеты; дефолт `ctrl+option+space` (+миграция); два режима хоткея и Escape на всех активных фазах; вертикальная тёмная панель с cancel сверху / level / confirm снизу + confirm-команда + drag с сохранением позиции; сидинг 19 терминов (+миграция) и решение по детерминированным поправкам; выбор Parakeet V3 основной / Whisper Turbo альтернативой в рекомендациях/онбординге; отключение/удаление апдейтера и облачной постобработки; раздел «Конфиденциальность» и 7 разделов; русский язык по умолчанию + замена 36 строк Handy и `Info.plist`.
- **P1:** отключаемая история и удаление аудио (включая сироты); «очистить всё»; убрать AutoSubmit; надёжный автозапуск/подпись; локализация detail-ошибок и терминов; исправление подписей «Продвинутые/Отлаживать/Ярлыки/Наложение»; обновление `default_settings.json`.
- **P2:** внутренние имена (`handy` crate, события, `HandyPasteProvider`), CSP/asset scope, свои зеркала моделей/офлайн-бандл, сокращение набора локалей.

## 7. Что проверить после правок (живая проверка)

- Онбординг на чистом профиле: язык RU, дефолт хоткея `Control+Option+Space`, выбор Parakeet V3, загрузка/проверка sha256, запрос только Mic+Accessibility.
- Запись: вертикальная тёмная панель, cancel/confirm, уровень, drag + перезапуск приложения (позиция сохранилась), Escape в recording/transcribing/processing, always-on-top поверх полноэкранных приложений, отсутствие перехвата фокуса.
- Вставка в Codex/ChatGPT/Notes/Terminal: текст вставлен, буфер восстановлен, Enter не отправлен.
- Словарь: 19 терминов в чистом профиле и после миграции старого store; смешанные фразы; ложноположительные («уголовный кодекс», «питон»); отсутствие эха терминов.
- Приватность: история выключена → файлы не появляются/удаляются; отмена не оставляет WAV; мониторинг сети (`lsof -i`/sniffer) на старте и во время диктовки — только допустимые запросы (в идеале ноль); апдейтер не активен.
- Брендинг: `grep -ri "handy" src src-tauri/src src-tauri/tauri.conf.json src-tauri/Info.plist src/i18n/locales/ru | …` — только внутренние имена/лицензии; `bun scripts/check-translations.ts`.
