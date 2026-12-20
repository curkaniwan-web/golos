# Отчёт: Windows x64 для «Голоса» — что сделано, что проверено, что нет

Снимок: 2026-12-20 ~14:35 MSK. Репозиторий:
[`curkaniwan-web/golos`](https://github.com/curkaniwan-web/golos), ветка `main`.
Целевая платформа по запросу: Windows 10/11 x64 (пользователи Windows).
Фактическая среда сборки/проверки Windows — облачный раннер
`windows-latest` в GitHub Actions, **не** настольная Windows 10/11 и не
физический компьютер с Windows. Это главное ограничение отчёта.

## 1. Коротко

- Проект «Голос» (форк Handy 0.10.3, MIT) доработан под Windows x64:
  брендинг установщика и exe, иконка, NSIS-установщик с русским языком и
  portable-режимом, `publisher`/`copyright`, PowerShell-скрипт загрузки
  моделей, платформенные подписи горячих клавиш в UI, онбординг на не-macOS,
  README и документация.
- Windows-сборка и дымовой тест автоматизированы в
  [`.github/workflows/build-windows.yml`](../.github/workflows/build-windows.yml).
- Успешный прогон на итоговом коде:
  **run [`50615478406`](https://github.com/curkaniwan-web/golos/actions/runs/50615478406)**
  (commit `818ec65`, 20.12.2026, 13:49:50–14:03:36 MSK / 10:49:50–11:03:36 UTC):
  `build` — 12m56s, `smoke` — 45s, оба `success`.
  Предыдущий зелёный прогон —
  [`50614035090`](https://github.com/curkaniwan-web/golos/actions/runs/50614035090)
  на `242e6af` (12m24s + 50s).
- Собраны и проверены: NSIS-установщик `Golos-1.0.0-windows-x64-setup.exe`
  (в CI-артефакте — `Голос_1.0.0_x64-setup.exe`; 17 173 611 Б, SHA-256
  `e2811359…dacd6329`), portable-архив
  `Golos-1.0.0-portable-x64.zip` (33 380 435 Б, SHA-256
  `b4a988f6…b9de1a31`), `SHA256SUMS.txt` в UTF-8.
- В smoke-тесте на Windows реально выполнены: тихая portable-установка
  установщиком, проверка состава установленной папки (app-local VC++ runtime,
  `transcribe.dll`, `ggml*.dll`, `ggml-cpu-*.dll`, `ggml-vulkan.dll`, VAD),
  загрузка/проверка Parakeet V3 скриптом `scripts/download-models.ps1`,
  `--list-devices`, `--list-models --json` и офлайн-распознавание трёх русских
  WAV (01, 05, 07) через `handy.exe --transcribe-file … --json` с дефолтами
  продукта (язык `ru`, словарь 19 терминов, `translate_to_english=false`). Все
  проверки прошли; тексты совпали с ожидаемыми; подробности — в разделе 3.
- **Интерактивный GUI на реальном рабочем столе Windows не проверялся**:
  окно, мастер первого запуска, микрофон, `Ctrl+Space`, оверлей и его
  перетаскивание, трей, вставка в приложения, автозапуск, удаление,
  SmartScreen, WebView2 и Vulkan на реальной видеокарте. Это требует ручного
  прогона на Windows 10/11 (чек-лист — в разделе 6).
- Windows ARM64 и MSI не собираются; подписи нет (SmartScreen предупредит);
  автообновление отключено.

### 1.1. Коммит `818ec65` и скорость (важно для провенанса)

Во время подготовки релиза, в 13:49:42 MSK, в `main` появился коммит
[`818ec65`](https://github.com/curkaniwan-web/golos/commit/818ec65)
«Скорость: держать модель и микрофонный поток тёплыми по умолчанию»
(автор — тот же GitHub-аккаунт; судя по сообщению и README — параллельная
работа с реальным Apple M5 / macOS 27.2.1). Он меняет дефолты для новых
установок: `model_unload_timeout = never` (модель не выгружается из памяти),
`lazy_stream_close = true` (поток микрофона остаётся открытым 30 с между
диктовками), правит `LazyStreamClose.tsx`, добавляет тест
`default_settings_keep_model_and_stream_warm` и вписывает в README замеры
нативной ARM64 CPU-сборки на Apple M5. Этот коммит не откатывался: наша
документация перебазирована поверх него, Windows пересобран и повторно
проверен на `818ec65` (run `50615478406`). macOS arm64 пересобран на `818ec65`
(run `50616745891`, см. раздел 4); Intel-архив позже (20.12.2026, 14:53–15:12
MSK) пересобран на этом Intel Mac из `818ec65` и заменён в релизе (см. раздел
4). Замеры на M5 взяты из коммита/README и независимо нами не перепроверялись;
**опубликованный Metal-архив arm64 на Apple Silicon не запускался**.

## 2. Что изменено в проекте под Windows

Полный diff — коммиты
[`31b5b32`](https://github.com/curkaniwan-web/golos/commit/31b5b32) и
[`242e6af`](https://github.com/curkaniwan-web/golos/commit/242e6af)
(предыдущие изменения macOS — `27f62a0`, `d407503`; `818ec65` — см. 1.1).

| Область | Изменение | Где |
| --- | --- | --- |
| Сборка/установщик | Убран `bundle.windows.signCommand` (профиль подписи Handy/Azure недоступен и ломал бандлинг); добавлены `nsis.template = nsis/installer.nsi`, `installerIcon`, `languages: ["Russian","English"]`; `publisher: "Голос"`, `copyright`; `createUpdaterArtifacts: false` | `src-tauri/tauri.conf.json` |
| Иконка | `src-tauri/icons/icon.ico` заменена на логотип «Голоса» (7 кадров 16–256 px из `brand/golos-icon-1024.png`); используется установщиком и exe | `src-tauri/icons/icon.ico` |
| Windows CI | Workflow `Build Windows (x64)`: long paths, Bun, Rust MSVC, Vulkan SDK 1.4.309.0, `vcpkg spirv-headers`, `HANDY_VC_REDIST_DIRS` (CRT + OpenMP), сборка NSIS, сборка portable ZIP, `SHA256SUMS.txt` (UTF-8), артефакты; job `smoke` — portable-установка, проверка layout, скрипт моделей, CLI-распознавание с проверками; `push main` (кроме docs-only путей) + `workflow_dispatch` | `.github/workflows/build-windows.yml` |
| Загрузка моделей | Новый `scripts/download-models.ps1` (PowerShell 5.1+/7): закреплённые URL и SHA-256, `.part` + атомарная замена, `curl.exe`/`Invoke-WebRequest`, `-Whisper`, `-ModelDir` / `GOLOS_MODEL_DIR` / `%APPDATA%\ru.golos.app\models` | `scripts/download-models.ps1` |
| Поведение | Для не-macOS `onboarding_completed=false` по умолчанию (мастер первого запуска показывается на чистой Windows); существующие настройки не мигрируют; macOS-дефолт `true` сохранён | `src-tauri/src/settings.rs` |
| UI/локализация | Подписи горячих клавиш зависят от ОС (`Ctrl+Space` на Windows, `Control+Option+Space` на macOS, `Ctrl+Alt+Space` на Linux, `Alt+Space` иначе) в настройках и диагностике клавиатуры; тексты про «этот Mac», приватность и Accessibility исправлены; 29 локалей, `{{shortcut}}` | `src/lib/utils/keyboard.ts`, `HotkeysSettings.tsx`, `KeyboardDiagnostic.tsx`, `src/i18n/locales/*/translation.json`, `keyboard.test.ts` |
| Скорость (не наша правка, `818ec65`) | `model_unload_timeout = never`, `lazy_stream_close = true` по умолчанию; тест `default_settings_keep_model_and_stream_warm`; README с замерами на M5 | `src-tauri/src/settings.rs`, `src/components/settings/LazyStreamClose.tsx`, `README.md` |
| Документация | README переписан под macOS + Windows (установка, portable, модели, горячие клавиши, данные, ограничения); `docs/WINDOWS_CI.md`, `docs/WINDOWS_AUDIT.md`, этот отчёт, `docs/RELEASE_v1.0.0.md` | `README.md`, `docs/` |

Проверки фронтенда (выполнены локально до Windows-прогонов):
`bun run test:keyboard`, `bun run check:translations` (28 языков + ru, 735
ключей), Prettier, `bun run lint`, `bun run build` — все успешно (exit 0).
Rust на macOS после правок `settings.rs` не пересобирался (кроме сборки
macOS-артефактов, см. раздел 4); Windows-компиляция обеих веток подтверждена
CI. `818ec65` добавил `settings.rs`-тест и изменил дефолты; на Windows его
проверяет CI-прогон `50615478406`.

## 3. Успешный прогон Windows CI (`50615478406`, `818ec65`)

Ссылки:
[run](https://github.com/curkaniwan-web/golos/actions/runs/50615478406) ·
[build job](https://github.com/curkaniwan-web/golos/actions/runs/50615478406/job/156181183925) ·
[smoke job](https://github.com/curkaniwan-web/golos/actions/runs/50615478406/job/156185094964) ·
[workflow](https://github.com/curkaniwan-web/golos/blob/main/.github/workflows/build-windows.yml)

### 3.1. Среда раннера

- `windows-latest` GitHub-hosted, x64; `--list-devices` показал
  `CPU: AMD EPYC 7763 64-Core Processor`, 16 378 МБ VRAM/памяти в отчёте
  движка; GPU у раннера нет, поэтому распознавание шло на CPU
  (`bound_backend: "CPU"`).
- Vulkan SDK 1.4.309.0 + загрузчик `C:\Windows\System32\vulkan-1.dll`
  (present: True); `vcpkg install spirv-headers:x64-windows`;
  `HANDY_VC_REDIST_DIRS` из `vswhere` (CRT + OpenMP).
- Время: `build` 10:49:53–11:02:49 UTC (12m56s), `smoke`
  11:02:51–11:03:36 UTC (45s); общий run 13m46s. Компилятор Rust: 10
  предупреждений (включая мёртвый код оверлея под Windows, см. раздел 5).
- Кэш Rust был тёплым; модель Parakeet в smoke-прогоне уже лежала в кэше
  (`OK (already present)`), но её SHA-256 всё равно проверен скриптом.

### 3.2. Сборка и артефакты

- `handy.exe` — 32 991 232 Б, `PE32+ executable (GUI) x86-64`;
  NSIS-установщик `Голос_1.0.0_x64-setup.exe` (имя в CI-артефакте; в релизе —
  `Golos-1.0.0-windows-x64-setup.exe`) — 17 173 611 Б,
  `PE32 executable (GUI) Intel 80386, Nullsoft Installer self-extracting
  archive` (32-битная оболочка NSIS — норма; приложение внутри x64);
  portable ZIP — 33 380 435 Б, 25 элементов (22 DLL, exe, `portable`,
  `resources\`).
- Portable ZIP распакован и проверен локально: `handy.exe` x86-64;
  app-local VC++ runtime (`msvcp140.dll`, `msvcp140_1.dll`, `msvcp140_2.dll`,
  `msvcp140_atomic_wait.dll`, `msvcp140_codecvt_ids.dll`, `vcruntime140.dll`,
  `vcruntime140_1.dll`, `vcruntime140_threads.dll`, `vcomp140.dll`),
  `transcribe.dll` (2 625 536 Б), `ggml.dll`, `ggml-base.dll`,
  `ggml-vulkan.dll` (42 925 056 Б), 9 модулей `ggml-cpu-*.dll`;
  `resources\models\silero-vad-v6.2-F32.gguf` (1 241 056 Б); маркер
  `portable` = `Handy Portable Mode`; `unzip -t` — ошибок нет.
- Метаданные ресурсов `handy.exe` (извлечены из UTF-16LE): `CompanyName` —
  «Голос», `FileDescription` — «Голос», `ProductName` — «Голос»,
  `FileVersion`/`ProductVersion` — `1.0.0`, `LegalCopyright` — «© 2026 Голос.
  Основано на Handy © cjpais и участники проекта (MIT).» — то есть
  `publisher`/`copyright` реально попали в exe (проверено и на run
  `50614035090`, и на run `50615478406`). `MANUFACTURER` в `installer.nsi`
  берётся из `bundle.publisher` (используется для `Publisher` в «Установке и
  удалении программ»), но саму запись в реестре на Windows глазами не смотрели.
- Артефакт CI `golos-windows-x64` (50 211 001 Б): установщик, portable ZIP,
  `SHA256SUMS.txt` (194 Б, UTF-8, обе строки с корректным кириллическим
  именем; хеши совпадают с файлами).

SHA-256 финальных Windows-файлов. В CI-артефакте `golos-windows-x64` они лежат
как `Голос_1.0.0_x64-setup.exe` и `Golos-1.0.0-portable-x64.zip` (именно эти
имена — в `SHA256SUMS.txt` артефакта); в GitHub-релизе кириллица в именах
ассетов не допускается, поэтому установщик опубликован как
`Golos-1.0.0-windows-x64-setup.exe` (содержимое и SHA-256 те же). В релизном
`SHA256SUMS.txt` — латинские имена:

| Файл | Байт | SHA-256 |
| --- | ---: | --- |
| `Golos-1.0.0-windows-x64-setup.exe` (в CI: `Голос_1.0.0_x64-setup.exe`) | 17 173 611 | `e2811359880f9255769072b6bd70325a6996d07d459f647b1888d1f2dacd6329` |
| `Golos-1.0.0-portable-x64.zip` | 33 380 435 | `b4a988f64e9fc4f29ada4707163505a738928f220696c5622777287fb9de1a31` |

В предыдущем зелёном прогоне `50614035090` (`242e6af`) были
17 173 584 Б (`6687f8b1…ba6d`) и 33 380 034 Б (`667ede1e…fade0`): байты
меняются от меток времени сборки и от изменений `818ec65`; хеши всегда берутся
из `SHA256SUMS.txt` конкретного релиза.

### 3.3. Smoke job: установка, модель, распознавание

Шаги `Silent portable install` → `Download Parakeet V3 model` → `CLI smoke
test` прошли. Установленная папка: `handy.exe`, `portable`, `Data`, `resources`,
DLL; проверка layout в workflow подтвердила:
`Portable install layout OK: 9 ggml-cpu-*.dll modules, VC++ runtime +
transcribe/ggml DLLs present`; VAD-файл на месте. `Data\logs\handy.log`
создан приложением (портативные данные пишутся в `Data`).
Parakeet V3 Q8_0 (739 508 576 Б) взят из кэша workflow в
`smoke-run\Data\models`; скрипт `download-models.ps1` проверил SHA-256 и
сообщил `OK (already present)`.

`--list-devices` (exit 0):

```text
transcribe-cpp compute devices:
  index=0 kind=cpu name=AMD EPYC 7763 64-Core Processor                 vram=16378MB
```

`--list-models --json` (exit 0): 83 модели в каталоге, установлена
`handy-computer/parakeet-tdt-0.6b-v3-gguf/parakeet-tdt-0.6b-v3-Q8_0.gguf`
(`is_downloaded: true`, 705 MB).

`--transcribe-file <wav> --model handy-computer/parakeet-tdt-0.6b-v3-gguf/parakeet-tdt-0.6b-v3-Q8_0.gguf --json`
— все три вызова exit 0, `bound_backend: "CPU"`, `requested_device:
"settings"`, `model` — закреплённый Parakeet V3:

| Клип | Длительность | `load_ms` | `best_ms` | RTF (× реального времени) | Результат |
| --- | ---: | ---: | ---: | ---: | --- |
| `01_short_5s.wav` | 4,876 с | 338 | 1002 | 4,87× | «Открой настройки и проверь, какая модель распознавания речи выбрана сейчас по умолчанию.» |
| `05_mixed_terms.wav` | 28,886 с | 352 | 5939 | 4,86× | «Сегодня мы обсудим, как Codex и DeepSeek Harness помогают писать код. Я открыл Claude Code и попросил собрать компонент на React и TypeScript. Потом мы добавили анимации в Remotion, проверили JavaScript и Python, а также экспортировали иконки SVG. Изменения я запушил в GitHub, описал App и подключил MCP. Для аналитики рынка используем TradingView и Pine Script, а сделки тестируем на Binance и Bybit. Отдельно в списке есть Delta IS, Лига Роботов и проект Life in Lines.» |
| `07_translation_trap.wav` | 20,991 с | 365 | 4065 | 5,16× | «Мы не переводим этот текст на английский. Дословный перевод здесь только запутает. Лига Роботов является названием школы, а не фразой про роботов. Delta IS является именем компании, а не английским предложением. Пользователь диктует по-русски, и в тексте должны остаться русские слова, а не их перевод. Проверь, что фраза жди ответа осталась на русском языке.» |

Что это доказывает: установщик тихо ставится в portable-режиме; portable-папка
самодостаточна по составу (exe + все DLL + ресурсы); приложение стартует в
режиме CLI, читает настройки по умолчанию (`selected_language=ru`,
`translate_to_english=false`, словарь из 19 терминов — в логе
`vocabulary_terms=19`), загружает Parakeet V3 на CPU, распознаёт русскую речь
без перевода, сохраняет термины (Codex, DeepSeek Harness, React, TypeScript,
MCP, TradingView, Binance, Bybit, Life in Lines, Лига Роботов, Delta IS) и не
переводит текст; результат и тайминги — как у ожидаемого продукта. Скорость на
AMD EPYC 7763: 4,9–5,2× реального времени на CPU (в предыдущем прогоне на
EPYC 9V74 — 4,7–7,0×: разброс хостед-раннеров).

Логи smoke-прогона приложены к релизу:
`golos-windows-smoke-logs.zip` (`smoke-logs/*.json`, `*.err.txt`,
`list-devices.txt`, `list-models.json` и `smoke-run/Data/logs/handy.log`);
в них видны `Transcription language: ru (Selected)`, `vocabulary_terms=19`,
`Output language evidence: UserSelected("ru")`.

### 3.4. История прогонов и исправленная ошибка теста

- **`50615478406`** (`818ec65`, 20.12.2026 13:49–14:03 MSK): `build` 12m56s,
  `smoke` 45s — **success**; артефакты этого прогона в релизе.
- **`50614035090`** (`242e6af`): `build` 12m24s, `smoke` 50s — **success**;
  первый полностью зелёный Windows-прогон (до `818ec65`), CPU AMD EPYC 9V74.
- **`50611605573`** (`31b5b32`): `build` — **success** (установщик и
  portable-архив собраны и загружены), `smoke` — **failure** на шаге CLI.

Причина падения `50611605573` — ошибка самого тестового скрипта, не
приложения: `handy.exe` собирается как GUI-subsystem
(`#![windows_subsystem = "windows"]` в `src-tauri/src/main.rs`), поэтому вызов
`& $exe … 1> out 2> err` в PowerShell не ждёт завершения процесса и не задаёт
`$LASTEXITCODE` — smoke мгновенно получил пустые файлы и «5 problems».
Исправлено в `242e6af`: запуск через
`Start-Process -Wait -PassThru -NoNewWindow -RedirectStandardOutput/-Error`
с получением настоящего `ExitCode`; тогда же:
- `SHA256SUMS.txt` переведён на UTF-8 (в первом артефакте кириллическое имя
  установщика превращалось в `?????` из-за `-Encoding ASCII`);
- добавлена проверка app-local DLL и VAD в установленной portable-папке;
- `push`-триггер получил `paths-ignore` для `docs/**`, `README.md`,
  `build-macos.yml`, чтобы docs-only коммиты не пересобирали Windows-бинарники;
- README уточнён: `Escape` не отменяет уже начавшуюся вставку.

Первый артефакт сохранён локально в `publish/release/windows-first/` (в релиз
не входит); артефакт `50614035090` — в `publish/release/windows-run2/` (не
входит); артефакт `50615478406` — в `publish/release/windows-final/` и в
релизе.

## 4. macOS: что уже было проверено (контекст релиза)

- **Intel x86_64**: локальная сборка из `818ec65` (новые дефолты скорости) на
  этом MacBook Air 2018 (i5-8210Y, 8 ГБ, macOS 14.8.9), 20.12.2026,
  14:53–15:12 MSK (`bun run tauri build --bundles app`, 18 мин 4 с), установлена
  в `/Applications/Голос.app` (бинарник `f6e97398…550e5`, Mach-O x86_64, ad-hoc
  + hardened runtime, `codesign --verify --deep --strict` — valid). Архив
  `Golos-1.0.0-macos-x86_64.zip` — 15 940 188 Б, SHA-256
  `55f70ae4…bbf88ad`; 29 файлов, без AppleDouble; распакованная из архива копия
  `Голос.app` проходит `codesign --verify --deep --strict` и совпадает по
  бинарнику со сборкой и установленным приложением. Прежний архив (до
  `818ec65`, 15 948 946 Б, `1014dee6…6834e78c`) заменён в релизе и сохранён
  локально в `scratch/Golos-1.0.0-macos-x86_64.pre-818ec65.zip`.
  - GUI после обновления: запуск, загрузка новых настроек
    (`model_unload_timeout: Never`, `lazy_stream_close: true`), запись и отмена
    по `--toggle-transcription`. После отмены worker с моделью остался жив
    (RSS ~240–540 МБ, без выгрузки), поток микрофона закрылся ровно через 30 с
    после остановки записи (12:16:16 → 12:16:46 UTC в `handy.log`). Успешная
    живая диктовка/вставка после обновления не перепроверялась; онбординг,
    микрофон и живая диктовка проверялись ранее на сборке до `818ec65`.
  - CLI на 8 русских WAV (Parakeet V3, CPU): все `exit 0`, тексты совпали с
    прежними; 4,88 с → 2,07 с, 15,93 с → 6,97 с, 24,2 с → 11,7 с, 32,25 с →
    27,07 с, 60,88 с → 29,81 с. Первый прогон `02_medium_15s` совпал по времени
    с заменой приложения и дал пустой JSON (`exit 0`, 7,28 с); повторный прогон
    успешен. Whisper Turbo на этом CPU для живой диктовки по-прежнему
    непригоден (194 с на 4,9 с — оценка на сборке до `818ec65`).
- **Apple Silicon arm64**:
  - В CI на `macos-26` собран Metal-архив. Первый прогон —
    [run `50609388962`](https://github.com/curkaniwan-web/golos/actions/runs/50609388962)
    на `27f62a0` (~15m19s, `success`): Mach-O arm64, линковка
    Metal/MetalKit/AVFoundation/CoreAudio, ad-hoc подпись с runtime-флагами,
    `codesign --verify --deep --strict`; но на реальном Apple Silicon этот
    Metal-архив не запускался.
  - После `818ec65` Metal-архив пересобран:
    [run `50616745891`](https://github.com/curkaniwan-web/golos/actions/runs/50616745891)
    на `818ec65` — **success**, job 9m51s; артефакт `golos-macos-arm64`
    проверен локально: `Golos-1.0.0-macos-arm64.zip` (в артефакте
    `Голос-arm64.zip`) 15 673 753 Б, SHA-256
    `62f51a0ffc01f8b50591c3389be1229c94fb435eefc536a96b8418cf0f5ce20a`
    (совпадает с внутренним `SHA256SUMS.txt`), Mach-O arm64, линковка
    Metal/MetalKit/AVFoundation/CoreAudio, ad-hoc подпись с runtime-флагами,
    `codesign --verify --deep --strict` — valid. Архив включает новые дефолты
    скорости (модель не выгружается, поток 30 с). На реальном Apple Silicon не
    запускался.
  - В `818ec65`/README приведены замеры **локальной нативной ARM64 CPU-сборки
    (без Metal)** на Apple M5, macOS 27.2.1: Parakeet V3 4,88 с → 0,36 с,
    15,93 с → 1,44 с, 60,88 с → 5,62 с; живая диктовка 21,7 с → 1,54 с
    распознавания + 0,23 с вставки; x86_64 через Rosetta на том же M5 —
    3,16 / 9,71 / 35,58 с. Эти цифры взяты из коммита/README и независимо не
    перепроверялись; к опубликованному Metal-архиву они не относятся.
- Windows-правки не меняют поведение macOS, кроме текстов интерфейса; `818ec65`
  меняет дефолты и для macOS. Провенанс артефактов: Windows — `818ec65`
  (`50615478406`); arm64 — `818ec65` (`50616745891`); Intel — `818ec65`
  (локальная сборка 20.12.2026, 14:53–15:12 MSK; архив в релизе заменён).

## 5. Что НЕ проверено и известные ограничения

**Не проверено на реальной Windows 10/11 (нужен ручной прогон):**

1. Интерактивный запуск `handy.exe` как GUI: создание окна и оверлея, мастер
   первого запуска, разрешение микрофона, запись с WASAPI-микрофона, VAD,
   `Ctrl+Space` (глобальный хук HandyKeys и Tauri-фолбэк), PTT/Toggle,
   подтверждение, `Escape`, вставка `Ctrl+V` в Codex/ChatGPT/Notes/браузер,
   буфер обмена, elevated-приложения.
2. Новые дефолты `818ec65` в GUI: модель остаётся в памяти навсегда (больше
   потребление RAM; на 16 ГБ это ожидаемо допустимо, но не измерялось), поток
   микрофона живёт 30 с между диктовками (переключение устройства/микрофона в
   это окно не проверялось). CLI-smoke эти дефолты не проверяет по существу
   (процесс завершается после распознавания); есть только unit-тест
   `default_settings_keep_model_and_stream_warm`.
3. Оверлей: перетаскивание, позиция, Top/Bottom, DPI 100–200 %, несколько
   мониторов, прозрачность/always-on-top, поведение при скрытии окна.
4. Трей (иконка/меню/tooltip), автозапуск, single-instance, закрытие окна,
   удаление, ярлыки, запись `Publisher` в «Установке и удалении программ»,
   русские страницы NSIS и их вид (в CI установка тихая; язык системы раннера
   — английский; portable-страница выбора режима в шаблоне остаётся
   английской).
5. Запуск на «чистой» Windows без Visual C++ Redistributable и без Visual
   Studio: app-local DLL (включая `msvcp140*`, `vcruntime140*`, `vcomp140*`)
   проверены в составе portable-папки, но на раннере `windows-latest` runtime
   может быть установлен системно; Windows загружает app-local DLL в первую
   очередь, однако запуск на чистой VM не выполнялся.
6. WebView2: установка/загрузка bootstrapper в обычном (не portable) режиме,
   работа WebView2 в офлайне; обычная установка в `%LOCALAPPDATA%\Голос` (в CI
   проверена только portable).
7. SmartScreen/антивирус/Defender на неподписанном установщике и на хуке
   HandyKeys; скорость и память на типичном ноутбуке; Vulkan-бэкенд на
   реальной видеокарте (в CI — только CPU, GPU у раннера нет); загрузка
   моделей через UI (в CI — скриптом).
8. Windows ARM64, MSI/WiX, подпись кода, автообновление — не делались.
   Автообновление в конфиге отключено (`createUpdaterArtifacts: false`,
   пустые endpoints), меню/запросы обновления не проверялись в GUI.

**Известные ограничения (задокументированы в README):**

- Позиция оверлея на Windows не сохраняется между запусками/показами:
  `load_saved_overlay_position` и связанные функции под Windows не
  используются (компилятор подтверждает: `function
  load_saved_overlay_position is never used`, `OVERLAY_STREAM_WIDTH/HEIGHT`
  — всего 10 предупреждений). Панель можно перетаскивать во время показа, но
  при следующем показе она возвращается к позиции по умолчанию. Это
  осознанно принятое ограничение (не реализовано); аудит относит его к HIGH-2.
- Установщик и архив не подписаны → SmartScreen; portable-страница выбора
  режима установки на английском.
- `Escape` отменяет запись/распознавание; уже начавшуюся вставку отменить
  нельзя (README уточнён).
- Вставка в приложения, запущенные от администратора, требует запуска
  «Голоса» от администратора (ограничение UIPI Windows).
- Для Windows 10 без WebView2 может понадобиться интернет при установке
  (стандартный bootstrapper Tauri).
- Прочие замечания аудита (LOW): остатки отключённого updater, устаревший
  раздел Windows в `BUILD.md`, мёртвый код оверлея под Windows, счётчик
  `clear_history` считает удалённые WAV, а не записи — не исправлялись в этом
  этапе (кроме README про Escape).
- macOS-ограничения — в README (Intel Whisper Turbo непригоден для живой
  диктовки; M5-замеры относятся к CPU-сборке; Metal-архив не запускался на
  Apple Silicon; позиция оверлея на macOS сохраняется).

## 6. Чек-лист ручной проверки на Windows 10/11 (для пользователя/тестировщика)

1. Скачать `Golos-1.0.0-windows-x64-setup.exe` и `SHA256SUMS.txt`; сверить
   `Get-FileHash .\Golos-1.0.0-windows-x64-setup.exe -Algorithm SHA256` с
   `e2811359…dacd6329` (или `certutil -hashfile … SHA256`).
2. Запустить установщик (SmartScreen: «Подробнее» → «Выполнить в любом
   случае»). Проверить русский язык страниц, обычную установку в
   `%LOCALAPPDATA%\Голос`, ярлык в «Пуск», запуск, мастер первого запуска,
   разрешение микрофона.
3. Скачать модель в UI или
   `powershell -ExecutionPolicy Bypass -File .\download-models.ps1`;
   проверить `%APPDATA%\ru.golos.app\models\`.
4. `Ctrl+Space`: запись/стоп, вставка в Блокнот, Word, браузер, Codex/ChatGPT;
   проверить `Escape` во время записи и распознавания, PTT/Toggle,
   `Ctrl+Shift+Space` (пост-обработка), elevated-приложение.
5. Проверить оверлей: перетаскивание, Top/Bottom, DPI/мультимонитор; убедиться,
   что позиция после перезапуска не сохраняется (ожидаемо).
6. Проверить, что после первой диктовки модель остаётся в памяти (быстрый
   повторный ответ), поток микрофона не мешает смене устройства; при нехватке
   RAM — вернуть выгрузку через таймаут в настройках, если доступно.
7. Проверить трей, автозапуск, историю, словарь, удаление; отсутствие
   updater-запросов; portable-режим (установка Portable / распаковка ZIP,
   данные в `Data\`), в т.ч. на чистой Windows без Visual Studio.
8. Проверить наличие `msvcp140.dll`, `vcruntime140.dll`, `vcomp140.dll`,
   `transcribe.dll`, `ggml-vulkan.dll` рядом с `handy.exe` и запуск на машине
   без установленного VC++ Redistributable.

## 7. Аудит и его статус

Независимый аудит: [`docs/WINDOWS_AUDIT.md`](WINDOWS_AUDIT.md) (снимок
13:12 MSK, обновлён после CI). Итог:

- **BLOCKER-1** (Windows CI не запускался) — снят: `50615478406` (и до него
  `50614035090`) успешен; найденные аудитом дефекты workflow (`SHA256SUMS`
  ASCII, portable ZIP best-effort) исправлены/проверены: SHA-UTF-8 подтверждён
  артефактом; portable ZIP создаётся (остаётся best-effort по дизайну, в
  успешных прогонах присутствует и проверен).
- **HIGH-1** (app-local VC++ runtime) — проверено наличие всех CRT/OpenMP
  DLL в установленной portable-папке и portable ZIP; запуск на чистой
  Windows без системного redist — не проверялся (см. раздел 5).
- **HIGH-2** (позиция оверлея не восстанавливается) — не реализовано,
  задокументировано в README; подтверждено предупреждениями компилятора;
  остаётся ограничением.
- **MEDIUM-1** (drag в non-activating WebView2) — не проверено вживую.
- **MEDIUM-2** (portable-страница NSIS на английском) — принято, описано в
  README.
- **MEDIUM-3** (`publisher`/`copyright`) — заданы в `31b5b32`, подтверждены
  в метаданных exe; отображение в ARP не проверялось глазами.
- **LOW** — см. раздел 5; `BUILD.md`, мёртвый код, `clear_history` не
  трогались.

## 8. Как воспроизвести

```bash
# Windows: вручную или push в main (изменения не только в docs/README)
gh workflow run build-windows.yml --repo curkaniwan-web/golos --ref main
gh run watch <run-id> --repo curkaniwan-web/golos

# Артефакты запуска
gh run download <run-id> --repo curkaniwan-web/golos -n golos-windows-x64
gh run download <run-id> --repo curkaniwan-web/golos -n golos-windows-smoke-logs
```

Локально на Windows (из исходников):

```powershell
bun install
bun run tauri build --bundles nsis
# -> src-tauri\target\release\bundle\nsis\Голос_1.0.0_x64-setup.exe
```

Требования: Visual Studio 2022 Build Tools (MSVC, Windows SDK), Rust stable
MSVC, Bun, CMake, Vulkan SDK 1.4.309.0, `spirv-headers:x64-windows` через
vcpkg; `HANDY_VC_REDIST_DIRS` можно не задавать вне CI, если CRT ставится
системно (но для переносимого комплекта см. `docs/WINDOWS_CI.md`).

## 9. Вывод

Для Windows x64 сделано всё, что можно сделать без физической Windows:
исходники и конфигурация доработаны, установщик и portable-архив собираются в
CI, реальная установка и офлайн-распознавание русской речи проверены на
Windows-раннере (включая итоговый коммит `818ec65`), артефакты и хеши
опубликованы. Это **не заменяет** ручной GUI-тест на настольной Windows 10/11:
интерактивная часть (микрофон, горячие клавиши, оверлей, вставка, трей, мастер
первого запуска, новые «тёплые» дефолты) пока не проверена, и до такого
прогона Windows-сборку следует считать проверенной на уровне CLI/установки, а
не на уровне пользовательского опыта. Ограничение по позиции оверлея и
отсутствие подписи/ARM64/MSI указаны явно.
