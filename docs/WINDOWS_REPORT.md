# Отчёт: Windows x64 для «Голоса» — что сделано, что проверено, что нет

Снимок: 2026-12-20 ~14:05 MSK. Репозиторий:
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
- Успешный прогон: **run
  [`50614035090`](https://github.com/curkaniwan-web/golos/actions/runs/50614035090)**
  (commit `242e6af`, 20.12.2026, 10:34:34–10:47:55 UTC = 13:34–13:47 MSK):
  `build` — 12m24s, `smoke` — 50s, оба `success`.
- Собраны и проверены: NSIS-установщик `Голос_1.0.0_x64-setup.exe`
  (17 173 584 Б), portable-архив `Golos-1.0.0-portable-x64.zip`
  (33 380 034 Б), `SHA256SUMS.txt` в UTF-8.
- В smoke-тесте на Windows реально выполнены: тихая portable-установка
  установщиком, проверка состава установленной папки, загрузка Parakeet V3
  скриптом `scripts/download-models.ps1`, `--list-devices`,
  `--list-models --json` и офлайн-распознавание трёх русских WAV (01, 05, 07)
  через `handy.exe --transcribe-file … --json` с дефолтами продукта
  (язык `ru`, словарь 19 терминов, `translate_to_english=false`). Все проверки
  прошли, тексты совпали с ожидаемыми; подробности — в разделе 3.
- **Интерактивный GUI на реальном рабочем столе Windows не проверялся**:
  окно, мастер первого запуска, микрофон, `Ctrl+Space`, оверлей и его
  перетаскивание, трей, вставка в приложения, автозапуск, удаление,
  SmartScreen, WebView2 и Vulkan на реальной видеокарте. Это требует ручного
  прогона на Windows 10/11 (чек-лист — в разделе 6).
- Windows ARM64 и MSI не собираются; подписи нет (SmartScreen предупредит);
  автообновление отключено.

## 2. Что изменено в проекте под Windows

Полный diff — коммиты
[`31b5b32`](https://github.com/curkaniwan-web/golos/commit/31b5b32) и
[`242e6af`](https://github.com/curkaniwan-web/golos/commit/242e6af)
(предыдущие изменения macOS — `27f62a0`, `d407503`).

| Область | Изменение | Где |
| --- | --- | --- |
| Сборка/установщик | Убран `bundle.windows.signCommand` (профиль подписи Handy/Azure недоступен и ломал бандлинг); добавлены `nsis.template = nsis/installer.nsi`, `installerIcon`, `languages: ["Russian","English"]`; `publisher: "Голос"`, `copyright`; `createUpdaterArtifacts: false` | `src-tauri/tauri.conf.json` |
| Иконка | `src-tauri/icons/icon.ico` заменена на логотип «Голоса» (7 кадров 16–256 px из `brand/golos-icon-1024.png`); используется установщиком и exe | `src-tauri/icons/icon.ico` |
| Windows CI | Workflow `Build Windows (x64)`: long paths, Bun, Rust MSVC, Vulkan SDK 1.4.309.0, `vcpkg spirv-headers`, `HANDY_VC_REDIST_DIRS` (CRT + OpenMP), сборка NSIS, сборка portable ZIP, `SHA256SUMS.txt` (UTF-8), артефакты; job `smoke` — portable-установка, скрипт моделей, CLI-распознавание с проверками; `push main` (кроме docs-only путей) + `workflow_dispatch` | `.github/workflows/build-windows.yml` |
| Загрузка моделей | Новый `scripts/download-models.ps1` (PowerShell 5.1+/7): закреплённые URL и SHA-256, `.part` + атомарная замена, `curl.exe`/`Invoke-WebRequest`, `-Whisper`, `-ModelDir` / `GOLOS_MODEL_DIR` / `%APPDATA%\ru.golos.app\models` | `scripts/download-models.ps1` |
| Поведение | Для не-macOS `onboarding_completed=false` по умолчанию (мастер первого запуска показывается на чистой Windows); существующие настройки не мигрируют; macOS-дефолт `true` сохранён | `src-tauri/src/settings.rs` |
| UI/локализация | Подписи горячих клавиш зависят от ОС (`Ctrl+Space` на Windows, `Control+Option+Space` на macOS, `Ctrl+Alt+Space` на Linux, `Alt+Space` иначе) в настройках и диагностике клавиатуры; тексты про «этот Mac», приватность и Accessibility исправлены; 29 локалей, `{{shortcut}}` | `src/lib/utils/keyboard.ts`, `HotkeysSettings.tsx`, `KeyboardDiagnostic.tsx`, `src/i18n/locales/*/translation.json`, `keyboard.test.ts` |
| Документация | README переписан под macOS + Windows (установка, portable, модели, горячие клавиши, данные, ограничения); новые `docs/WINDOWS_CI.md`, `docs/WINDOWS_AUDIT.md`, этот отчёт; `README`/release notes | `README.md`, `docs/` |

Проверки фронтенда (выполнены локально до Windows-прогона):
`bun run test:keyboard`, `bun run check:translations` (28 языков + ru, 735
ключей), Prettier, `bun run lint`, `bun run build` — все успешно (exit 0).
Rust на macOS не пересобирался после правок `settings.rs` (ветка non-macOS);
Windows-компиляция обеих веток подтверждена CI.

## 3. Успешный прогон Windows CI (`50614035090`)

Ссылки:
[run](https://github.com/curkaniwan-web/golos/actions/runs/50614035090) ·
[build job](https://github.com/curkaniwan-web/golos/actions/runs/50614035090/job/156176630406) ·
[smoke job](https://github.com/curkaniwan-web/golos/actions/runs/50614035090/job/156180351939) ·
[workflow](https://github.com/curkaniwan-web/golos/blob/main/.github/workflows/build-windows.yml)

### 3.1. Среда раннера

- `windows-latest` GitHub-hosted, x64; `--list-devices` показал
  `CPU: AMD EPYC 9V74 80-Core Processor`, 16 378 МБ VRAM/памяти в отчёте
  движка; GPU у раннера нет, поэтому распознавание шло на CPU
  (`bound_backend: "CPU"`).
- Vulkan SDK 1.4.309.0 + загрузчик `C:\Windows\System32\vulkan-1.dll`
  (present: True); `vcpkg install spirv-headers:x64-windows`;
  `HANDY_VC_REDIST_DIRS` из `vswhere` (CRT + OpenMP).
- Время: `build` 10:34:37–10:47:01 UTC (12m24s), `smoke`
  10:47:04–10:47:54 UTC (50s); общий run 13m21s. Rust release-сборка
  `Finished in 9m 20s`; предупреждения компилятора — 10 (включая мёртвый код
  оверлея под Windows, см. раздел 5).

### 3.2. Сборка и артефакты

- `handy.exe` — 32 991 232 Б, `PE32+ executable (GUI) x86-64`;
  NSIS-установщик `Голос_1.0.0_x64-setup.exe` — 17 173 584 Б,
  `PE32 executable (GUI) Intel 80386, Nullsoft Installer self-extracting
  archive` (32-битная оболочка NSIS — норма; приложение внутри x64);
  portable ZIP — 33 380 034 Б, 25 элементов (22 DLL, exe, `portable`,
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
  `publisher`/`copyright` реально попали в exe. `MANUFACTURER` в
  `installer.nsi` берётся из `bundle.publisher` (используется для `Publisher`
  в «Установке и удалении программ»), но саму запись в реестре на Windows
  глазами не смотрели.
- Артефакт CI `golos-windows-x64` (50 210 340 Б): установщик, portable ZIP,
  `SHA256SUMS.txt` (194 Б, UTF-8, обе строки с корректным кириллическим
  именем; хеши совпадают с файлами).

SHA-256 финальных Windows-файлов (совпадают с `SHA256SUMS.txt` артефакта):

| Файл | Байт | SHA-256 |
| --- | ---: | --- |
| `Голос_1.0.0_x64-setup.exe` | 17 173 584 | `6687f8b1a38489a2d491948a5a33579752e509f978c855de393740198235ba6d` |
| `Golos-1.0.0-portable-x64.zip` | 33 380 034 | `667ede1e26556f60c5defa1dc1a3b13b0c1a2863de4e2e364b76f80d807fade0` |

### 3.3. Smoke job: установка, модель, распознавание

Шаги `Silent portable install` → `Download Parakeet V3 model` → `CLI smoke
test` прошли. Установленная папка: `handy.exe`, `portable`, `Data`, `resources`,
DLL; проверка layout в workflow подтвердила:
`Portable install layout OK: 9 ggml-cpu-*.dll modules, VC++ runtime +
transcribe/ggml DLLs present`; VAD-файл на месте. `Data\logs\handy.log`
создан приложением (портативные данные пишутся в `Data`).
Parakeet V3 Q8_0 (739 508 576 Б) скачан `download-models.ps1` в
`smoke-run\Data\models` и проверен SHA-256 (на раннере заняло ~3 с; кэш
модели в этом прогоне не восстановился — cache miss, это не влияет на
результат).

`--list-devices` (exit 0):

```text
transcribe-cpp compute devices:
  index=0 kind=cpu name=AMD EPYC 9V74 80-Core Processor                 vram=16378MB
```

`--list-models --json` (exit 0): 83 модели в каталоге, установлена
`handy-computer/parakeet-tdt-0.6b-v3-gguf/parakeet-tdt-0.6b-v3-Q8_0.gguf`
(`is_downloaded: true`, 705 MB).

`--transcribe-file <wav> --model handy-computer/parakeet-tdt-0.6b-v3-gguf/parakeet-tdt-0.6b-v3-Q8_0.gguf --json`
— все три вызова exit 0, `bound_backend: "CPU"`, `requested_device:
"settings"`, `model` — закреплённый Parakeet V3:

| Клип | Длительность | `load_ms` | `best_ms` | RTF (× реального времени) | Результат |
| --- | ---: | ---: | ---: | ---: | --- |
| `01_short_5s.wav` | 4,876 с | 304 | 1033 | 4,72× | «Открой настройки и проверь, какая модель распознавания речи выбрана сейчас по умолчанию.» |
| `05_mixed_terms.wav` | 28,886 с | 314 | 4143 | 6,97× | «Сегодня мы обсудим, как Codex и DeepSeek Harness помогают писать код. Я открыл Claude Code и попросил собрать компонент на React и TypeScript. Потом мы добавили анимации в Remotion, проверили JavaScript и Python, а также экспортировали иконки SVG. Изменения я запушил в GitHub, описал App и подключил MCP. Для аналитики рынка используем TradingView и Pine Script, а сделки тестируем на Binance и Bybit. Отдельно в списке есть Delta IS, Лига Роботов и проект Life in Lines.» |
| `07_translation_trap.wav` | 20,991 с | 314 | 3092 | 6,79× | «Мы не переводим этот текст на английский. Дословный перевод здесь только запутает. Лига Роботов является названием школы, а не фразой про роботов. Delta IS является именем компании, а не английским предложением. Пользователь диктует по-русски, и в тексте должны остаться русские слова, а не их перевод. Проверь, что фраза жди ответа осталась на русском языке.» |

Что это доказывает: установщик тихо ставится в portable-режиме; portable-папка
самодостаточна по составу (exe + все DLL + ресурсы); приложение стартует в
режиме CLI, читает настройки по умолчанию (`selected_language=ru`,
`translate_to_english=false`, словарь из 19 терминов — в логе
`vocabulary_terms=19`), загружает Parakeet V3 на CPU, распознаёт русскую речь
без перевода, сохраняет термины (Codex, DeepSeek Harness, React, TypeScript,
MCP, TradingView, Binance, Bybit, Life in Lines, Лига Роботов, Delta IS) и не
переводит текст; результат и тайминги — как у ожидаемого продукта. Скорость на
AMD EPYC 9V74: 4,7–7,0× реального времени на CPU.

Логи smoke-прогона приложены к релизу:
`golos-windows-smoke-logs.zip` (`smoke-logs/*.json`, `*.err.txt`,
`list-devices.txt`, `list-models.json` и `smoke-run/Data/logs/handy.log`);
в них видны `Transcription language: ru (Selected)`, `vocabulary_terms=19`,
`Output language evidence: UserSelected("ru")`.

### 3.4. Первый прогон (`50611605573`) и исправленная ошибка теста

Первый прогон на commit `31b5b32`
([run 50611605573](https://github.com/curkaniwan-web/golos/actions/runs/50611605573)):
`build` — **success** (установщик и portable-архив собраны и загружены),
`smoke` — **failure** на шаге CLI.

Причина — ошибка самого тестового скрипта, не приложения: `handy.exe`
собирается как GUI-subsystem (`#![windows_subsystem = "windows"]` в
`src-tauri/src/main.rs`), поэтому вызов `& $exe … 1> out 2> err` в PowerShell
не ждёт завершения процесса и не задаёт `$LASTEXITCODE` — smoke мгновенно
получил пустые файлы и «5 problems». Исправлено в `242e6af`: запуск через
`Start-Process -Wait -PassThru -NoNewWindow -RedirectStandardOutput/-Error`
с получением настоящего `ExitCode`; тогда же:
- `SHA256SUMS.txt` переведён на UTF-8 (в первом артефакте кириллическое имя
  установщика превращалось в `?????` из-за `-Encoding ASCII`);
- добавлена проверка app-local DLL и VAD в установленной portable-папке;
- `push`-триггер получил `paths-ignore` для `docs/**`, `README.md`,
  `build-macos.yml`, чтобы docs-only коммиты не пересобирали Windows-бинарники.

Второй прогон `50614035090` на `242e6af` — оба job `success` (см. выше).
Первый артефакт сохранён локально в `publish/release/windows-first/` (в релиз
не входит); артефакт второго прогона — в `publish/release/windows-final/`.

## 4. macOS: что уже было проверено (контекст релиза)

- **Intel x86_64**: собрано и проверено вживую на этом MacBook Air 2018
  (i5-8210Y, 8 ГБ, macOS 14.8.9): запуск GUI, онбординг/микрофон, живая
  диктовка и CLI; артефакт `Голос-x86_64.zip` (15 948 946 Б, SHA-256
  `1014dee6…6834e78c`).
- **Apple Silicon arm64**: собрано в CI
  ([run 50609388962](https://github.com/curkaniwan-web/golos/actions/runs/50609388962),
  `macos-26`, commit `27f62a0`, ~15m19s); проверено по артефакту: Mach-O
  arm64, линковка Metal/MetalKit/AVFoundation/CoreAudio, ad-hoc подпись с
  runtime-флагами, `codesign --verify --deep --strict`; артефакт
  `Голос-arm64.zip` (15 674 043 Б, SHA-256 `90412639…356df16ff8`).
  На реальном Apple Silicon не запускалось.
- Windows-правки этого этапа не меняют поведение macOS, кроме текстов
  интерфейса (подписи клавиш, формулировки про Mac); macOS-артефакты собраны
  из более ранних коммитов (`27f62a0` / локальная сборка Intel) — см. release
  notes.

## 5. Что НЕ проверено и известные ограничения

**Не проверено на реальной Windows 10/11 (нужен ручной прогон):**

1. Интерактивный запуск `handy.exe` как GUI: создание окна и оверлея, мастер
   первого запуска, разрешение микрофона, запись с WASAPI-микрофона, VAD,
   `Ctrl+Space` (глобальный хук HandyKeys и Tauri-фолбэк), PTT/Toggle,
   подтверждение, `Escape`, вставка `Ctrl+V` в Codex/ChatGPT/Notes/браузер,
   буфер обмена, elevated-приложения.
2. Оверлей: перетаскивание, позиция, Top/Bottom, DPI 100–200 %, несколько
   мониторов, прозрачность/always-on-top, поведение при скрытии окна.
3. Трей (иконка/меню/tooltip), автозапуск, single-instance, закрытие окна,
   удаление, ярлыки, запись `Publisher` в «Установке и удалении программ»,
   русские страницы NSIS и их вид (в CI установка тихая; язык системы раннера
   — английский; portable-страница выбора режима в шаблоне остаётся
   английской).
4. Запуск на «чистой» Windows без Visual C++ Redistributable и без Visual
   Studio: app-local DLL (включая `msvcp140*`, `vcruntime140*`, `vcomp140*`)
   проверены в составе portable-папки, но на раннере `windows-latest` runtime
   может быть установлен системно; Windows загружает app-local DLL в первую
   очередь, однако запуск на чистой VM не выполнялся.
5. WebView2: установка/загрузка bootstrapper в обычном (не portable) режиме,
   работа WebView2 в офлайне; обычная установка в
   `%LOCALAPPDATA%\Голос` (в CI проверена только portable).
6. SmartScreen/антивирус/Defender на неподписанном установщике и на хуке
   HandyKeys; скорость и память на типичном ноутбуке; Vulkan-бэкенд на
   реальной видеокарте (в CI — только CPU, GPU у раннера нет); загрузка
   моделей через UI (в CI — скриптом).
7. Windows ARM64, MSI/WiX, подпись кода, автообновление — не делались.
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

## 6. Чек-лист ручной проверки на Windows 10/11 (для пользователя/тестировщика)

1. Скачать `Голос_1.0.0_x64-setup.exe` и `SHA256SUMS.txt`; сверить
   `Get-FileHash .\Голос_1.0.0_x64-setup.exe -Algorithm SHA256` с
   `6687f8b1…ba6d` (или `certutil -hashfile … SHA256`).
2. Запустить установщик (SmartScreen: «Подробнее» → «Выполнить в любом
   случае»). Проверить русский язык страниц, обычную установку в
   `%LOCALAPPDATA%\Голос`, ярлык в «Пуск», запуск, мастер первого запуска,
   разрешение микрофона.
3. Скачать модель в UI или
   `powershell -ExecutionPolicy Bypass -File .\scripts\download-models.ps1`;
   проверить `%APPDATA%\ru.golos.app\models\`.
4. `Ctrl+Space`: запись/стоп, вставка в Блокнот, Word, браузер, Codex/ChatGPT;
   проверить `Escape` во время записи и распознавания, PTT/Toggle,
   `Ctrl+Shift+Space` (пост-обработка), elevated-приложение.
5. Проверить оверлей: перетаскивание, Top/Bottom, DPI/мультимонитор; убедиться,
   что позиция после перезапуска не сохраняется (ожидаемо).
6. Проверить трей, автозапуск, историю, словарь, удаление; отсутствие
   updater-запросов; portable-режим (установка Portable / распаковка ZIP,
   данные в `Data\`), в т.ч. на чистой Windows без Visual Studio.
7. Проверить наличие `msvcp140.dll`, `vcruntime140.dll`, `vcomp140.dll`,
   `transcribe.dll`, `ggml-vulkan.dll` рядом с `handy.exe` и запуск на машине
   без установленного VC++ Redistributable.

## 7. Аудит и его статус

Независимый аудит: [`docs/WINDOWS_AUDIT.md`](WINDOWS_AUDIT.md) (снимок
13:12 MSK, обновлён после CI). Итог:

- **BLOCKER-1** (Windows CI не запускался) — снят: `50614035090` успешен;
  найденные аудитом дефекты workflow (`SHA256SUMS` ASCII, portable ZIP
  best-effort) исправлены/проверены: SHA-UTF-8 подтверждён артефактом;
  portable ZIP создаётся (остаётся best-effort по дизайну, в успешном
  прогоне присутствует и проверен).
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
Windows-раннере, артефакты и хеши опубликованы. Это **не заменяет** ручной
GUI-тест на настольной Windows 10/11: интерактивная часть (микрофон, горячие
клавиши, оверлей, вставка, трей, мастер первого запуска) пока не проверена,
и до такого прогона Windows-сборку следует считать проверенной на уровне
CLI/установки, а не на уровне пользовательского опыта. Ограничение по
позиции оверлея и отсутствие подписи/ARM64/MSI указаны явно.
