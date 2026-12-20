# Аудит совместимости «Голос» с Windows

**Снимок:** 2026-12-20 13:12 MSK. Канонический источник — `publish/golos`, **HEAD `31b5b32`** (`Windows x64: сборка NSIS/portable, PowerShell-скрипт моделей, UI и CI с дымовым тестом`), в котором уже закоммичены `.github/workflows/build-windows.yml`, `scripts/download-models.ps1`, `docs/WINDOWS_CI.md`, обновлённый `README.md`, `icon.ico`, `tauri.conf.json`, `settings.rs`, i18n и этот аудит (в ранней редакции). В рабочем дереве после коммита изменён только `docs/WINDOWS_AUDIT.md` (эта, дополненная редакция); Windows-workflow и его файлы на момент снимка закоммичены, но **не запускались**. Номера строк в `build-windows.yml` — ориентир (файл правился во время аудита, проверяйте по именам шагов). Выводы — по состоянию на момент снимка.

**Метод:** только чтение исходников и конфигов; сравнение с upstream-клоном `Handy/` (0.10.3) и с `Golos/` (upstream + рабочие изменения форка); upstream-пример Windows CI — `Golos/.github/workflows/build.yml`. Сборка под Windows, `cargo check --target *-pc-windows-msvc`, запуск workflow, установщика и приложения **не выполнялись** (нет Windows-хоста/раннера в этой сессии). Все выводы о рантайме — статический анализ, если не сказано иное. Единственный изменённый этим аудитом файл — этот документ.

## Краткий вывод

- В **собственно изменениях форка** не найдено жёстко зашитых macOS/unix-путей и un-gated unix-API, ломающих Windows: `std::fs`/`PathBuf`, `portable::app_data_dir`, `signal_handle::send_transcription_input`, `confirm_dictation`, регистрация Escape-cancel и очистка WAV кросс-платформенны; Windows-пути `%APPDATA%\ru.golos.app` и portable `Data` используются единообразно. `tauri.windows.conf.json` (упаковка `transcribe-libs` рядом с exe) на месте.
- **Windows-workflow закоммичен (`31b5b32`), но ещё ни разу не запускался:** `.github/workflows/build-windows.yml` (x64, `windows-latest`) статически выглядит в целом правильным — Vulkan SDK + SPIRV-Headers, `HANDY_VC_REDIST_DIRS`, сборка NSIS, portable-установка и headless-CLI smoke-тест на реальном русском аудио. **Но:** зелёного прогона/артефактов пока нет; в шаге checksums есть дефект с кириллицей; portable ZIP собирается best-effort; smoke проверяет только CLI (не GUI/оверлей/вставку/онбординг) и не доказывает работу app-local VC++ runtime на чистой Windows. До зелёного прогона Windows CI заявления о поддержке Windows не подтверждены.
- **Два конкретных риска релиза:** (1) без экспорта `HANDY_VC_REDIST_DIRS` установщик молча уедет без app-local VC++ runtime (workflow теперь экспортирует — проверить, что шаг проходит и DLL реально в артефактах); (2) на Windows **не восстанавливается сохранённая позиция оверлея** — перетаскивание работает только в рамках текущего показа, `overlay_position.json` пишется, но никогда не читается. README уже задокументировал это как ограничение Windows; если оно принято продуктом — это осознанный компромисс, если требование требует сохранения позиции и на Windows — HIGH.
- Косметика/локализация установщика: страница portable-режима в `installer.nsi` остаётся на английском; `publisher`/`copyright` в конфиге не заданы; `BUILD.md` содержит устаревшие Handy-инструкции (README и `docs/WINDOWS_CI.md` уже обновлены под Windows и закоммичены в `31b5b32`). `icon.ico` заменён в `31b5b32` (в начале аудита был байт-в-байт Handy), `signCommand` удалён — проверить иконку визуально.

## Ранжированные находки

### BLOCKER-1. Windows-workflow закоммичен, но не запускался; в нём остаются дефекты

**Где/состояние:** `.github/workflows/build-windows.yml` (HEAD `31b5b32`, ~487 строк): job `build` на `windows-latest` (x64, `timeout-minutes: 90`) и job `smoke` (Windows, Parakeet V3). В том же коммите — `scripts/download-models.ps1`, `docs/WINDOWS_CI.md`, обновлённый `README.md` с Windows-разделом, новый `icon.ico`. README уже описывает ограничение с позицией оверлея на Windows и неподписанный установщик. Ни одного запуска/артефакта нет: коммит сам по себе не доказывает сборку/работу на Windows, а любой дефект ниже проявится только на Windows. Остаточные замечания к коммиту: `docs/WINDOWS_CI.md` пока с placeholder-ссылкой на run и описанием best-effort portable ZIP; в рабочем дереве после коммита — только дополненный `docs/WINDOWS_AUDIT.md`.

**Что workflow уже закрывает (проверено по коду):**
- длинные пути (`LongPathsEnabled` + `core.longpaths`, шаг `Enable long paths`), Bun, Rust;
- Vulkan SDK 1.4.309.0 + `vcpkg install spirv-headers:x64-windows` и `CMAKE_PREFIX_PATH` (x64 transcribe-cpp с `dynamic-backends`+`vulkan`);
- `HANDY_VC_REDIST_DIRS` из `vswhere`/`VC\Redist\MSVC\<ver>\x64` (CRT + OpenMP), с проверкой `msvcp140.dll` и `vcomp140.dll`; затем `build.rs` кладёт DLL в `src-tauri/transcribe-libs`;
- preflight: `bundle.windows` есть, `signCommand` отсутствует; `--bundles nsis`; после сборки проверяются `handy.exe`, `transcribe-libs/*.dll`, `msvcp140.dll`/`vcruntime140.dll`/`vcomp140.dll`; portable-установка `/S /PORTABLE /D=...`, ZIP, `SHA256SUMS.txt`, upload `release-assets/`;
- smoke: Vulkan SDK, скачивание installer-артефакта, кэш модели, portable-установка в `smoke-run`, `scripts/download-models.ps1`, `--list-devices` (`kind=cpu`), `--list-models --json` (id + `is_downloaded` + `size_mb`), `--transcribe-file --json` для `01_short_5s`, `05_mixed_terms`, `07_translation_trap` с проверкой фраз/терминов/кириллицы, сохранение логов.

**Сверка smoke с кодом:** CLI-флаги и JSON-поля совпадают: `cli.rs:39-66` (`--list-devices`, `--list-models`, `--transcribe-file`, `--model`, `--json`), `lib.rs:469-661` (формат вывода, `kind=cpu` в `managers/transcription.rs:1887-1905`, `size_mb` в `managers/model.rs:51`); тестовые WAV (`testdata/audio/01,05,07`) есть в git; путь `smoke-run/Data/models` совпадает с portable `Data` + `models` (`managers/model.rs:883-888`); `scripts/download-models.ps1` кладёт файл с ожидаемым именем и SHA-256. Это хорошая основа, но не замена GUI-тестам и чистому Windows.

**Дефекты/что исправить:**
1. **Запустить workflow на GitHub** (push в `main` или Actions → Build Windows (x64) → Run workflow) и добиться зелёного прогона; проверить, что в HEAD действительно попали workflow, `scripts/download-models.ps1`, `docs/WINDOWS_CI.md`, `README.md`, `icon.ico`, `tauri.conf.json`, `settings.rs` и i18n (в `31b5b32` — да). После первого запуска заменить placeholder-ссылку в `docs/WINDOWS_CI.md` на реальный run URL и синхронизировать описание portable ZIP/checksums. **[BLOCKER — до первого зелёного прогона]**
2. **`SHA256SUMS.txt` ломает кириллицу:** шаг `Verify build outputs` пишет `"$hash  $($_.Name)" | Add-Content -Path $checksums -Encoding ASCII` (строка 249). Ожидаемое имя установщика — кириллическое: `docs/WINDOWS_CI.md:99` и `README.md:114,176` прямо указывают `Голос_1.0.0_x64-setup.exe`, так что ASCII-кодировка заменит буквы на `?`, и checksums станут непригодны для проверки. Исправить на `-Encoding utf8` (`pwsh` 7) и проверить содержимое файла; либо переименовывать артефакты в ASCII. **[MEDIUM/HIGH внутри workflow]**
3. **Portable ZIP — best-effort:** `Compress-Archive` обёрнут в `try/catch`, при ошибке только `Write-Warning`, сборка/upload продолжаются (строки 219-242). Релиз/README ожидают portable zip; сделать ошибку фатальной (`throw`) и проверять наличие ZIP в `release-assets/`, а также его содержимое (`handy.exe`, `portable`, `Data`, DLL). **[MEDIUM]**
4. **Smoke проверяет только headless CLI:** не проверяются обычная установка (не portable), ярлыки, uninstaller, реестр, `publisher/copyright`, онбординг, оверлей (drag/позиция/прозрачность), глобальный `Ctrl+Space`, PTT/HoldOrToggle, Escape-cancel, confirm, вставка `Ctrl+V`/`Shift+Insert`/elevated, трей, автозапуск, single-instance. Это нужно закрыть ручным чек-листом на реальном Windows (см. ниже) до релиза.
5. **App-local VC++ runtime на чистой машине не доказан:** на `windows-latest` VC++ redist установлен, поэтому smoke пройдёт и без app-local DLL. Проверка `Verify build outputs` смотрит `src-tauri/transcribe-libs`, а не содержимое установщика/ZIP; добавить проверку, что `msvcp140.dll`, `vcruntime140.dll` (и `vcomp140.dll` для x64) реально лежат в portable ZIP/установленном каталоге, и по возможности прогнать установку/CLI на чистой Windows VM без VS/VC++ redist.
6. **`bun install --frozen-lockfile` с fallback на `bun install`** (≈ строки 142-145): при сбое frozen-режима сборка меняет зависимости незаметно (только warning). Лучше понять причину и не ослаблять lockfile; для Windows-совместимости не критично. **[LOW]**
7. **Область охвата:** только x64 и только NSIS (`--bundles nsis` переопределяет `targets:"all"`, MSI не собирается); ARM64 не собирается. Если в требованиях/релизе есть ARM64 или MSI — добавить (ARM64-рецепт upstream: `Golos/.github/workflows/build.yml:260-295,335-345`; для ARM64 `transcribe-cpp` CPU-only, `Cargo.toml:150-156`); иначе явно указать в README, что Windows-поддержка — x64 NSIS + portable ZIP. **[LOW/scope]**
8. **Таймаут 90 минут** на cold build (Rust + transcribe-cpp + Vulkan/SPIRV + NSIS) может оказаться тесным (upstream даёт больше); при первом прогоне при необходимости увеличить. **[LOW]**

**Что сделать:** запустить workflow до зелёного; исправить п. 2-3 (можно сразу или после первого прогона, если он выявит ещё и Cyrillic/NSIS-проблемы), закрыть п. 4-5 вручную; после прогона приложить ссылку на job и артефакты. Обязательные шаги ниже уже реализованы в workflow — используйте как сверку и для ARM64/чистой VM:

1. `windows-latest`, checkout, Bun, Rust stable; длинные пути (`build.yml:66-72`) — **есть**.
2. **x64:** Vulkan SDK 1.4.309.0 + `vcpkg install spirv-headers:x64-windows` + `CMAKE_PREFIX_PATH` (`build.yml:154-159,360-376`) — **есть**.
3. **VC++ redist:** `HANDY_VC_REDIST_DIRS` (`build.yml:301-330`) — **есть**; проверить фактическое попадание DLL в артефакт (п. 5).
4. **ARM64 (если выпускается):** `--target aarch64-pc-windows-msvc`, `CMAKE_GENERATOR=Ninja`, `CC/CXX=clang-cl`, `CMAKE_C_COMPILER_TARGET=aarch64-pc-windows-msvc`, `RC=llvm-rc`, `TRANSCRIBE_CMAKE_ARGS=-DGGML_NATIVE=OFF -DGGML_OPENMP=OFF` (`build.yml:260-295`); при бандлинге DLL — `TAURI_WINDOWS_SIGNTOOL_PATH` (`build.yml:335-345`) — **не реализовано** (workflow только x64).
5. Сборка: `bun run tauri build` / `--bundles nsis`, без Azure-секретов; `signCommand` уже удалён; артефакты неподписанные (SmartScreen) — **есть**.
6. Проверки после сборки: `handy.exe` (имя бинарника — `handy`, не `Голос`), `transcribe-libs/*.dll`, `msvcp140/vcruntime140/vcomp140` рядом с exe; NSIS normal + portable; запуск; артефакты `*_x64-setup.exe` — **частично есть** (staged DLL проверяются; normal install/чистая VM — нет).

### HIGH-1. VC++ runtime: workflow теперь экспортирует `HANDY_VC_REDIST_DIRS`, но доставка DLL и запуск на чистой Windows не проверены

**Где:** `src-tauri/build.rs:70-133`. `stage_vc_runtime_dlls()` **не делает ничего**, если переменная не задана (`:84-86`); если задана и нет `msvcp140.dll`/`vcruntime140.dll` — паникует (`:119-127`). Комментарии в `Cargo.toml:131-143` и `build.rs:70-78` прямо говорят, что нативный стек линкуется с `/MD` и без app-local DLL приложение падает на машинах без свежего VC++ Redistributable (issue #1527). Upstream CI **обязательно** готовит эту переменную (`Golos/.github/workflows/build.yml:297-330`); **новый `build-windows.yml` теперь тоже** (шаг `Locate VC++ runtime redist for app-local bundling`, ≈ строки 104-133: CRT + OpenMP, `HANDY_VC_REDIST_DIRS` в `GITHUB_ENV`) и проверяет `msvcp140/vcruntime140/vcomp140` в `src-tauri/transcribe-libs`.

**Почему HIGH (остаточный риск):** если workflow не запускался/шаг упадёт/изменится, сборка всё ещё может пройти без app-local DLL (build.rs молчит при пустой переменной), и установщик уедет без runtime; на чистой Windows 10/11 без VC++ redist приложение не стартует. Smoke на `windows-latest` этого не докажет: там redist уже установлен. Ошибка не проявится на машине разработчика/раннере.

**Что сделать:** убедиться, что шаг `Locate VC++ runtime redist` проходит на `windows-latest`; проверить фактическое наличие `msvcp140.dll`, `vcruntime140.dll`, `vcomp140.dll` в установленном portable-каталоге/portable ZIP (а не только в `src-tauri/transcribe-libs`); прогнать установку/CLI на чистой Windows VM без VS/VC++ redist. Альтернатива, если app-local не нужен: явно зафиксировать требование установленного VC++ Redistributable в README/установщике, но это хуже для пользователей.

### HIGH-2. Позиция оверлея на Windows не сохраняется/не восстанавливается

**Где:**
- `src-tauri/src/lib.rs:1191-1204` — глобальный обработчик `WindowEvent::Moved` вызывает `overlay::remember_overlay_position` для `recording_overlay` **на всех платформах**.
- `src-tauri/src/overlay.rs:270-315` — `overlay_position_path`/`load_saved_overlay_position`/`remember_overlay_position` пишут/читают `<app_data>/overlay_position.json` (portable-aware).
- `src-tauri/src/overlay.rs:351-377` — `calculate_panel_position` (где вызывается `load_saved_overlay_position`, `:356`) помечен `#[cfg(target_os = "macos")]`.
- `src-tauri/src/overlay.rs:412-420` — в `calculate_overlay_position` сохранённая позиция подставляется только в macOS-ветке; `:460-505` (`windows_overlay_bounds`) и `:510-529` (`place_windows_overlay`) её вообще не читают и каждый раз ставят окно по центру монитора с курсором, Top/Bottom + offset; `:885-896` — Windows-ветка `update_overlay_position_on_main`.

**Итог на Windows:** пользователь может тащить панель в рамках показа, но при следующем показе/перезапуске `place_windows_overlay` снова ставит её по умолчанию (Top/Bottom, по центру монитора с курсором). `overlay_position.json` на Windows — мёртвая запись. **README в ходе аудита уже честно задокументировал это ограничение** (`README.md:21-24,226`: «на Windows панель перетаскивается в пределах показа, но после перезапуска возвращается к позиции по умолчанию»), поэтому если такое поведение принято продуктом — это осознанное ограничение, а не скрытый баг; если требование «позиция оверлея запоминается» распространяется и на Windows — HIGH остаётся. В любом случае остаются мёртвая запись файла и ловушка при будущей реализации; стоит либо реализовать сохранение, либо гейтить запись на macOS и убрать мёртвый код.

**Дополнительная ловушка при исправлении:** `WindowEvent::Moved` срабатывает и на **программное** `SetWindowPos` при каждом показе/смене состояния (`place_windows_overlay`). Если просто начать читать сохранённую позицию на Windows, то авто-позиция первого показа затрёт «дефолт» и навсегда зафиксируется; смена `overlay_position` (Top/Bottom), разрешения/монитора перестанет работать. Нужно отличать пользовательское перетаскивание от авто-позиционирования.

**Что сделать (вариант с сохранением функции):**
1. В `windows_overlay_bounds`/`place_windows_overlay` добавить ветку: если `load_saved_overlay_position` есть — перевести сохранённые logical-координаты в physical для монитора, содержащего центр сохранённой позиции (или монитора с курсором), зажать в границы его рабочей области; иначе — текущий Top/Bottom-дефолт. Учесть `windows_text_scale_factor` и mixed-DPI (сейчас `WindowEvent::Moved` сохраняет `position/scale_factor`, а `scale_factor()` при перемещении между мониторами может относиться уже к новому монитору — сохранять в одном согласованном пространстве, лучше physical + id/размер монитора).
2. Писать `overlay_position.json` только по окончании пользовательского drag (например, команда из фронтенда по `startDragging`/pointerup или флаг «auto-positioning» вокруг `place_windows_overlay`), а не по каждому `Moved`; либо очищать сохранённую позицию в `change_overlay_position_setting` (и при смене набора мониторов), чтобы Top/Bottom снова применялся.
3. Либо, если сохранение позиции на Windows не требуется, — явно гейтить `remember_overlay_position` в `lib.rs:1195` на macOS (`#[cfg(target_os = "macos")]`), чтобы не писать бесполезный файл; но тогда функциональность Windows-оверлея уже, чем у macOS.

**Проверка:** только на реальном Windows: перетащить панель → завершить диктовку → вызвать снова → перезапустить приложение → сменить Top/Bottom → переключить монитор/масштаб 100/150/200% и Accessibility text size.

### MEDIUM-1. Перетаскивание оверлея на Windows не проверено; возможен отказ `startDragging` на non-activating WebView2

**Где:** `src/components/overlay/RecordingOverlay.tsx:180-186` — `onPointerDown` вызывает `event.preventDefault()` и `getCurrentWindow().startDragging()` для всего, кроме `<button>`; обработчики — на `gv-panel` (`:243`) и `gv-notice` (`:218`). Право `core:window:allow-start-dragging` добавлено (`src-tauri/capabilities/default.json:8`). Окно оверлея на Windows создаётся с `.focusable(false).focused(false)` (`src-tauri/src/overlay.rs:603-604`), `accept_first_mouse(true)`, `always_on_top`, `skip_taskbar`, без декораций (`:598-601`).

**Риск:** `startDragging` на Windows реализуется через `WM_NCLBUTTONDOWN/HTCAPTION`; для неактивируемого WebView2-окна с `WS_EX_NOACTIVATE` и синтетическим pointerdown это не гарантировано. Кнопки оверлея на Windows работают (upstream), но drag из JS в таком окне на форке не проверялся. Если drag не работает, HIGH-2 теряет смысл (нечего сохранять), и требование «перетаскиваемый оверлей» на Windows не выполнено. Также `disabled={isWorking}` у кнопки отмены (`RecordingOverlay.tsx:254`) означает, что во время распознавания отмена доступна только через Escape (см. INFO про cancel) — если регистрация Escape не сработала, отменить нельзя.

**Что сделать:** проверить на реальном Windows мышью/тачпадом: drag во время recording и в notice-состоянии, клик по кнопкам не начинает drag, drag не приводит к dismiss notice; при отказе — нативный hit-test/`WM_NCHITTEST` на `HTCAPTION` или `data-tauri-drag-region` + отказ от `focusable(false)`, либо команда drag через Rust. Проверить оба `keyboard_implementation` (HandyKeys/Tauri), чтобы Escape-cancel работал.

### MEDIUM-2. Страница portable-режима NSIS остаётся английской; русская локализация установщика не проверена

**Где:** `src-tauri/nsis/installer.nsi:170-233` — кастомная страница «Choose Install Type» и подписи «Normal Installation», «Portable Installation», «Self-contained folder…», «Choose whether…» жёстко вшиты по-английски (`:183`, `:191`, `:197`, `:200`, `:203`), а не через `LangString`/`$(...)`. В `tauri.conf.json:82` добавлено `"languages": ["Russian", "English"]`; шаблон разворачивает языки через `{{#each languages}}` (`installer.nsi:525-528`) и `{{#each language_files}}` (`:530-532`). Обычные MUI-строки будут на русском, но кастомная страница portable и её заголовок — только английские.

**Что сделать:** перевести строки portable-страницы на `LangString`/языковые файлы (ru/en) либо сделать отдельные вставки по языку; проверить, что Tauri-бандлер действительно поставляет `Russian.nsh` для кастомного шаблона (иначе `MUI_LANGUAGE "Russian"`/`language_files` уронят сборку NSIS — это выяснится только в Windows CI). Проверить кириллицу на всех страницах, включая `Name`, `InstallDir`, ярлыки, uninstaller; `MUI_LANGDLL` и выбор языка. Комментарии `Handy` в `installer.nsi:1,3,6,220` и маркер `Handy Portable Mode` (`:600`, `:771`) — внутренние/совместимые; **не переименовывать маркер** без миграции (`src-tauri/src/portable.rs:118-124` проверяет именно его).

### MEDIUM-3. Метаданные издателя/копирайта для Windows не заданы

**Где:** в `src-tauri/tauri.conf.json` нет `bundle.publisher` и `bundle.copyright`; в `src-tauri/Cargo.toml:5` `authors = ["cjpais"]`; NSIS-шаблон подставляет `[{{manufacturer}}]` и `{{copyright}}` (`installer.nsi:41,54`) в `VIAddVersionKey`/`BrandingText`/реестр. Upstream Handy тоже не задаёт эти поля.

**Риск:** «Установка и удаление программ»/свойства exe/ярлык могут показать издателя `cjpais` (или пустое значение) и copyright Handy/пусто; это не Windows-совместимость, но бренд-дефект установщика.

**Что сделать:** задать `bundle.publisher` (например, «Голос» или юрлицо) и `bundle.copyright`; после сборки проверить `DisplayName`/`Publisher` в реестре `...\Uninstall`, `FileDescription`/`CompanyName` у `handy.exe`, ярлык и «Программы и компоненты». Заодно проверить, что `productName: "Голос"` даёт ожидаемые `%LOCALAPPDATA%\Голос`, пункт меню «Пуск» и uninstaller (`installer.nsi:65,117`).

### LOW-1. Остатки апдейтера Handy (не сетевой блокер)

**Где:** `capabilities/default.json:11` — `updater:default`; `tauri.conf.json:86-90` — pubkey upstream Handy при `endpoints: []`; `lib.rs:944` — плагин updater зарегистрирован; при этом `settings.rs:1536-1551` — `update_checks_forced_disabled()` всегда `true`, `createUpdaterArtifacts:false`; пункт трея «Проверить обновления» удаляется (`tray.rs:767-769`), UI-проверка гейтится (`UpdateChecker.tsx:43`). Фактических сетевых запросов/обновлений с Handy сейчас нет.

**Что сделать (гигиена):** убрать `updater:default` и Handy-pubkey (или явно задокументировать, почему оставлены), не восстанавливать upstream-endpoint; на Windows проверить, что в трее/футере нет пункта обновления и нет обращений в сеть. `tauri-plugin-updater` можно оставить только если нужен в будущем; для offline-сборки лучше удалить.

### LOW-2. Документация и Handy-остатки в build-документах

**Где:** `BUILD.md:244-263` всё ещё описывает `signCommand`/`trusted-signing-cli` и предлагает `--no-bundle`; в HEAD `31b5b32` `signCommand` уже удалён, так что инструкция устарела (и локальная сборка NSIS теперь не должна падать на подписи). `README.md` **уже обновлён и закоммичен** в `31b5b32` (Windows-раздел, ограничения, установка/portable/онбординг; см. `README.md:1,107-186,218-226`) — строки про `signCommand` там нет, но `BUILD.md` остаётся Handy-ориентированным (`BUILD.md` содержит брендинг/`Handy` в Windows-инструкциях). `docs/WINDOWS_CI.md` тоже в `31b5b32` и в целом соответствует workflow, но: ссылка на Actions-run — placeholder, а раздел про portable ZIP/SHA256SUMS нужно синхронизировать после исправления дефектов checksums/zip и первого прогона.

**Что сделать:** обновить `BUILD.md` (Windows-требования: MSVC Build Tools, Vulkan SDK + SPIRV-Headers для x64, VC++ runtime, Bun, WebView2, NSIS; сборка/установка/portable; неподписанные артефакты → SmartScreen), удалить/переписать секцию про `signCommand`; синхронизировать `docs/WINDOWS_CI.md` с финальным workflow и реальным run URL; при желании — русские комментарии/бренд в `installer.nsi`.

### LOW-3. Предупреждения мёртвого кода на Windows (если CI с `-D warnings`)

**Где:** `src-tauri/src/overlay.rs:317-345` — `monitor_logical_bounds`/`clamp_to_monitor` используются только в macOS-функции `calculate_panel_position` (`:351-377`); на Windows они не вызываются. Новые `OVERLAY_WIDTH`/`OVERLAY_HEIGHT`/`OVERLAY_STREAM_*` (`:51-56`) после перехода на единую панель 264×280 (`:65-66,90`) могут быть неиспользуемыми и на других платформах.

**Что сделать:** пометить macOS-only хелперы `#[cfg(target_os = "macos")]` (или `#[allow(dead_code)]`), удалить/использовать старые константы; если Windows-workflow запускает `cargo clippy -- -D warnings`, иначе сборка упадёт на предупреждениях. Обычный `tauri build` предупреждения не фатальны; ошибок компиляции в изменениях форка по чтению не выявлено.

### LOW-4 (попутно, не Windows-специфично). `clear_all_entries` возвращает число удалённых WAV, а не записей

**Где:** `src-tauri/src/managers/history.rs:455-483` — `deleted_count` инкрементируется только если WAV существовал и удалился (`:470-479`); `clear_all_entries` (`:722-739`) возвращает именно его; `commands/history.rs` `clear_history` отдаёт это значение в UI. Если файлы уже удалены/отсутствуют, команда вернёт 0, хотя записи БД удалены. Также `clear_all_entries` не эмитит `history-updated` — проверить, обновляет ли UI историю локально после `clearHistory`.

**Что сделать:** считать удалённые строки БД (или возвращать `entries.len()`), эмитить `HistoryUpdatePayload::Cleared`/аналог для обновления UI; на Windows это проявится так же, как на macOS.

### LOW-5 (попутно, не Windows-специфично). README говорит «Escape отменяет вставку», но после старта `utils::paste` отмена уже не проверяется

**Где:** `README.md:18,155,223` — «`Escape` отменяет запись, распознавание или вставку»; код проверяет `was_cancelled_since` перед post-processing, перед hook, перед стартом paste-потока (`actions.rs:823,855,867,899,926`) и до/после hook; но внутри `utils::paste` (поток `"paste"`, `actions.rs:923-970`; `clipboard.rs`) между шагами нет проверки cancel, а уже вставленный текст отменить нельзя. Escape, нажатый после начала вставки, выставит cancel и скроет оверлей по завершении, но не отменит саму вставку/восстановление буфера. На Windows это так же, как на macOS; проверить формулировку в README/UI или добавить проверку cancel между шагами paste (хотя бы перед отправкой Ctrl+V/Shift+Insert).

## Что проверено и признано корректным (по коду)

- **Нет добавленных macOS/unix-путей и unix-API в форке:** в добавленных строках `Golos` diff (`src/`, `src-tauri/`) нет `/Users/`, `/Applications`, `~/Library`, `osascript`, `open -a`, `.app/`, `std::os::unix`, `/bin/`, `libc::`, `NSPasteboard` и т.п.; macOS-код остаётся под `#[cfg(target_os = "macos")]` (`overlay.rs:638-674`, `secure_input.rs` и др.). `secure_input` на Windows — no-op-заглушки (`secure_input.rs:683-709`); `signal_handle` использует `signal-hook` только под `#[cfg(unix)]` (`signal_handle.rs:1-14,34`), а `send_transcription_input` — общий (`:16-24`).
- **Пути и portable:** `portable::app_data_dir` (`portable.rs:83-99`) — единая точка для истории/записей (`managers/history.rs:103-110`), моделей (`managers/model.rs:883-888`), позиции оверлея (`overlay.rs:270-315`); portable определяется маркером `portable` рядом с exe (`portable.rs:14-52`), данные — в `Data`; обычный Windows — `%APPDATA%\ru.golos.app` (Tauri `app_data_dir`). `tauri.windows.conf.json:4-6` кладёт `resources` и `transcribe-libs` в корень установки (рядом с `handy.exe`) — этот файл в форке не изменён.
- **Подтверждение диктовки:** `commands/mod.rs:20-31` (`confirm_dictation`) проверяет `is_recording()` и шлёт внешний Toggle через `signal_handle::send_transcription_input`; для PTT/HoldOrToggle/Toggle это корректно завершает запись (`transcription_coordinator.rs:398-405`, `679-688`); после confirm отпускание PTT-клавиши не перезапускает запись (release в `Processing` игнорируется, `:346-384`). Кросс-платформенно; на Windows не проверялось.
- **Escape-cancel:** обработчик `shortcut/handler.rs:61-68` теперь вызывает cancel по нажатию независимо от состояния записи; регистрация при старте записи (`actions.rs:684-686`), не снимается на время транскрипции (`:713-715`), снимается в `FinishGuard::drop` (`:112-120`); `shortcut/mod.rs:72-130` работает на всех не-Linux платформах, включая Windows (Linux отключён). Отмена проверяется до старта paste-потока, но не внутри уже начавшейся вставки — см. LOW-5. На Windows это означает, что Escape перехватывается глобально на всё время записи→транскрипции→вставки (дизайн-следствие: Esc в целевом приложении в этот момент отменит диктовку, а не закроет диалог); проверить вручную для обоих `keyboard_implementation` (`HandyKeys` по умолчанию на Windows, `settings.rs:241-247`; при сбое — fallback на Tauri, `shortcut/mod.rs`). Cancel-хоткей на Windows использует тот же `register_shortcut`, что и upstream.
- **Дефолты Windows:** `ctrl+space` (`settings.rs:1005-1006`, не изменён); `PasteMethod::CtrlV` (`:250-259`); `auto_submit = false` (`:730-732`); история включена, лимит 20 (`:734-740`); словарь — 19 терминов (`:677-702`); `onboarding_completed = false` на non-macOS (`:1014-1022`) — на Windows теперь показывается онбординг; Windows-ветки в онбординге есть (`usePermissions.ts:41-44,72-75,127-137`, `Permissions.tsx:99-110,159-180`), но первый запуск на Windows не проверялся.
- **Вставка/права:** при `Ctrl+V` в приложение с повышенными правами (UIPI) `clipboard.rs:886-918` определяет elevated foreground window, возвращает `PasteOutcome::Blocked` и показывает notice; это ограничение Windows, не баг форка. `Shift+Insert`/`Ctrl+Shift+V` доступны как альтернативы; `auto_submit` по умолчанию выключен. Вставка в реальные приложения (Codex/ChatGPT/Notes/Terminal) на Windows не проверялась.
- **Трей/автозапуск/single-instance:** tooltip трея заменён на «Голос» (`tray.rs:619-621`), tray-иконки обновлены; `tauri-plugin-autostart` (`lib.rs:952`, `autostart.rs`), single-instance — upstream-механизмы, не изменены; `start_hidden`/`show_tray_icon` — проверить на Windows.
- **История/очистка WAV:** при выключенной истории запись не сохраняется в БД, временный WAV удаляется по `hm.recordings_dir().join(&file_name)` (`actions.rs:874-895`); очистка при отмене — там же/в cancel-ветках; `std::fs::remove_file`/`PathBuf` кросс-платформенны; `commands::clear_history`/`update_history_enabled` (`commands/history.rs`) не содержат unix-вызовов. См. LOW-4 про счётчик.
- **Словарь:** `apply_seeded_aliases`/`apply_canonical_terms` (`audio_toolkit/text.rs`, `managers/transcription.rs`) — чистый Rust без платформенных API; Windows-нейтрально (компиляция не проверялась).
- **Иконка и подпись:** `src-tauri/icons/icon.ico` на старте аудита был байт-в-байт как в upstream `Handy/` (sha256 `ce77779…`); в 13:01 заменён (sha256 `89b653…`, 7 изображений 16×16…) и закоммичен в `31b5b32`; используется как `installerIcon` (`tauri.conf.json:81`) и иконка exe (`:36-42`). Визуально проверить, что это логотип «Голоса». `signCommand` с Azure-профилем `cjpais-dev`/`CJ-Signing` удалён (был в `27f62a0`); это правильно — upstream-подпись недоступна и ломала бы бандлинг. Артефакты без подписи → SmartScreen; если нужна подпись, настраивать собственный сертификат, а не возвращать Handy-профиль.
- **`icon.ico`/NSIS-языки/`tauri.windows.conf.json`** — см. также BLOCKER-1 (проверка сборкой).

## Что нельзя проверить без реального Windows

1. **Компиляция/линковка:** `cargo build` под `x86_64-pc-windows-msvc`/`aarch64-pc-windows-msvc`, сборка `transcribe-cpp` (Vulkan/SPIRV/dynamic-backends на x64; clang-cl/Ninja/OpenMP на ARM64), `hisi`/`handy-keys`/`rdev`/`enigo`/`windows` crate, новые `confirm_dictation`/`clear_history`/`confirm`-ветки. На macOS эти `#[cfg]`-ветки не компилируются.
2. **Установщик:** NSIS-сборка с `languages: ["Russian","English"]` и кастомным шаблоном; наличие `Russian.nsh`/`language_files`; кириллица в `Name`/`InstallDir`/путях/имени артефакта; portable-установка (страница, `portable` маркер, `Desktop\Голос`, `Data`); MSI при `targets:"all"`; uninstaller; ярлыки; `publisher`/`copyright`; WebView2 bootstrapper (по умолчанию Tauri может тянуть WebView2 из сети при установке — для офлайн-установки проверить/задать `webviewInstallMode`); `handy.exe` vs ожидаемое имя.
3. **Рантайм оверлея:** drag через `startDragging` в `focusable(false)` WebView2; сохранение/восстановление позиции (HIGH-2); Top/Bottom после drag; прозрачность/тень/always-on-top; DPI 100–200%, mixed-DPI, Accessibility text size; мультимонитор; Escape-cancel через HandyKeys/Tauri; confirm во время PTT/HoldOrToggle; отключённая кнопка X во время processing.
4. **Вставка:** Ctrl+V/Ctrl+Shift+V/Shift+Insert в Codex/ChatGPT/Notes/Terminal/браузере; восстановление буфера; `PasteOutcome::Blocked` для elevated-приложений и notice; auto-submit off; поведение при пустом/длинном тексте; задержки 60 мс.
5. **Горячие клавиши:** глобальный `Ctrl+Space` (конфликты с IME/другими приложениями), оба `keyboard_implementation`, PTT/Toggle/HoldOrToggle, Escape во время processing, смена раскладки; single-instance.
6. **Аудио/модели:** WASAPI-микрофон, VAD, смена устройств, `always_on_microphone`; загрузка каталога/модели (в т.ч. portable `Data`/`HF_HOME`), распознавание на x64 Vulkan/CPU и ARM64 CPU; первый запуск (онбординг, Windows microphone permission, `getWindowsMicrophonePermissionStatus`/`openMicrophonePrivacySettings`); офлайн-поведение.
7. **Интеграция с ОС:** трей (иконка/меню/tooltip, скрытие трея), автозапуск (реестр/Startup, portable-путь), закрытие окна, завершение сеанса, single-instance; отсутствие updater-сети; SmartScreen/неподписанный установщик.
8. **Прочее:** визуальная проверка нового `icon.ico`; скорость/память x64 Vulkan и ARM64 CPU; поведение после удаления/переустановки; portable-режим без записи в `%APPDATA%`; антивирус/Defender на `HandyKeys`-хуке.

## Чек-лист перед релизом Windows

- [ ] Запустить и успешно прогнать закоммиченный `.github/workflows/build-windows.yml` (x64; ARM64 — если выпускается) с Vulkan SDK + SPIRV-Headers, `HANDY_VC_REDIST_DIRS`, длинными путями; приложить лог/job. До первого запуска исправить: `SHA256SUMS.txt` (UTF-8 вместо ASCII), фатальную ошибку при сборке portable ZIP, синхронизировать `docs/WINDOWS_CI.md` (placeholder run URL, описание best-effort zip); проверить, что в HEAD есть `scripts/download-models.ps1`, `README.md`, `docs/WINDOWS_CI.md` (в `31b5b32` — есть).
- [ ] Проверить в артефакте: `handy.exe`, `transcribe-libs/*.dll`, `msvcp140.dll`, `vcruntime140.dll` (+ `vcomp140.dll` на x64) рядом с exe **и внутри portable ZIP/установщика**; запуск на чистой Windows без VS/VC++ redist.
- [ ] Установить NSIS в нормальном и portable-режиме; проверить русский установщик (включая portable-страницу), ярлыки, uninstaller, `Publisher`/`Copyright`, кириллицу в путях, запуск из `%LOCALAPPDATA%\Голос` и из `Desktop\Голос`, запись данных в `Data` в portable.
- [ ] Реализовать/проверить восстановление позиции оверлея на Windows (HIGH-2) и drag (MEDIUM-1); проверить, что смена Top/Bottom/монитора/DPI работает и позиция не «залипает» от авто-позиционирования.
- [ ] Проверить `Ctrl+Space`, PTT/Toggle/HoldOrToggle, Escape-cancel (включая processing), confirm, оба `keyboard_implementation`; вставку в целевые приложения и elevated-кейс; auto-submit off.
- [ ] Пройти онбординг на чистой Windows (микрофон, модель, Try it); проверить историю/словарь/приватность/очистку; проверить отсутствие updater-меню/запросов.
- [ ] Обновить `BUILD.md` (Windows-раздел, убрать устаревший `signCommand`, брендинг); README уже обновлён и закоммичен — вычитать и проверить соответствие коду; закоммитить дополненный `docs/WINDOWS_AUDIT.md` и прочие оставшиеся правки; перепроверить итоговый diff этим аудитом.
- [ ] Определиться с подписью (SmartScreen) и WebView2 install mode (онлайн/офлайн) для целевых пользователей.

## Примечание о снимке

Аудит выполнен по рабочему дереву, которое команда продолжала менять: в ходе аудита были удалены `signCommand`, добавлены языки NSIS, заменён `icon.ico`, изменены `settings.rs` (онбординг для non-macOS) и i18n, добавлены `scripts/download-models.ps1`, `.github/workflows/build-windows.yml`, `docs/WINDOWS_CI.md` и обновлённый `README.md`; в 13:10-13:11 MSK всё это (включая раннюю редакцию этого аудита) вошло в коммит `31b5b32`. После коммита в рабочем дереве изменён только дополненный `docs/WINDOWS_AUDIT.md`; Windows-workflow по-прежнему **не запускался**, и его файлы могли измениться после чтения. После первого прогона Windows CI нужен повторный прогон по итоговому дереву (особенно BLOCKER-1/HIGH-1/HIGH-2, `SHA256SUMS.txt`, portable ZIP, содержимое артефактов, README/`docs/WINDOWS_CI.md`) и фиксация результатов реального запуска на Windows.

> Примечание к ссылкам: `Handy/` и `Golos/` — локальные справочные копии на машине, где
> выполнялся аудит; в репозиторий они не входят.

## Пост-CI статус (снимок 2026-12-20 ~14:35 MSK, после прогонов 50611605573, 50614035090 и 50615478406)

Прогоны: [`50611605573`](https://github.com/curkaniwan-web/golos/actions/runs/50611605573)
(`31b5b32`: build success, smoke failure из-за `& $exe` для GUI-subsystem
бинарника; `SHA256SUMS.txt` с `?????`), исправления в `242e6af`, затем
[`50614035090`](https://github.com/curkaniwan-web/golos/actions/runs/50614035090)
(`242e6af`: build 12m24s + smoke 50s — **success**) — первый зелёный прогон.
Параллельный коммит `818ec65` («Скорость: держать модель и микрофонный поток
тёплыми по умолчанию») пересобран и проверен в
[`50615478406`](https://github.com/curkaniwan-web/golos/actions/runs/50615478406)
(`818ec65`: build 12m56s + smoke 45s — **success**). Этот прогон и его
артефакты — финальные для Windows x64. Подробности —
[`WINDOWS_REPORT.md`](WINDOWS_REPORT.md), устройство workflow —
[`WINDOWS_CI.md`](WINDOWS_CI.md).

| Пункт аудита | Статус после CI |
| --- | --- |
| **BLOCKER-1** (workflow не запускался; `SHA256SUMS` ASCII; portable ZIP best-effort; placeholder в docs) | **Снят.** Оба job успешны на `818ec65` (и ранее на `242e6af`). `SHA256SUMS.txt` финального прогона в UTF-8: `e2811359…dacd6329  Голос_1.0.0_x64-setup.exe`, `b4a988f6…b9de1a31  Golos-1.0.0-portable-x64.zip`; хеши совпадают с файлами. Portable ZIP создан (33 380 435 Б в `50615478406`; 33 380 034 Б в `50614035090`), распакован и проверен локально (25 элементов, 22 DLL, 9 `ggml-cpu-*`, VAD 1 241 056 Б, маркер `Handy Portable Mode`). Placeholder в `WINDOWS_CI.md` заменён ссылками на прогоны. Portable ZIP остался best-effort в workflow (при сбое установщик всё равно загружается); во всех трёх прогонах он успешен, наличие проверяется при выпуске. |
| **HIGH-1** (app-local VC++ runtime) | **Частично снят.** В установленной portable-папке проверены `msvcp140.dll`, `msvcp140_1.dll`, `msvcp140_2.dll`, `vcruntime140.dll`, `vcruntime140_1.dll`, `vcomp140.dll`, `transcribe.dll`, `ggml*.dll`, `ggml-vulkan.dll`, `ggml-cpu-*.dll`; smoke-скрипт теперь падает, если их нет. Portable ZIP содержит те же DLL. **Остаётся:** запуск на чистой Windows без системного VC++ Redistributable не проверялся (на `windows-latest` runtime может быть установлен). |
| **HIGH-2** (позиция оверлея не восстанавливается) | **Не реализовано, принято как ограничение** и описано в README и `WINDOWS_REPORT.md`; компилятор Windows подтверждает неиспользуемые `load_saved_overlay_position`/`OVERLAY_STREAM_WIDTH/HEIGHT` (10 warnings). Требует ручного GUI-теста/доработки. |
| **MEDIUM-1** (drag в `focusable(false)` WebView2) | **Не проверено** (нужен реальный рабочий стол Windows); остаётся в чек-листе. |
| **MEDIUM-2** (portable-страница NSIS на английском) | **Принято**, отражено в README. В CI установка тихая (`/S /PORTABLE`), русские страницы NSIS компилируются, но визуально не проверялись. |
| **MEDIUM-3** (`publisher`/`copyright`) | **Исправлено и подтверждено:** `bundle.publisher: "Голос"`, `copyright` в `tauri.conf.json`; в ресурсах `handy.exe` — `CompanyName`/`ProductName`/`FileDescription` «Голос», версия 1.0.0, строка copyright. `MANUFACTURER` в NSIS = publisher; запись `Publisher` в ARP глазами не проверялась. |
| **LOW-1** (остатки updater) | Не менялось; updater отключён (`createUpdaterArtifacts: false`, пустые endpoints), автообновление не проверялось. |
| **LOW-2** (`BUILD.md` устарел) | Не менялось (в этом этапе правились README и `docs/`). |
| **LOW-3** (мёртвый код overlay под Windows) | Не менялось; подтверждено 10 предупреждениями компилятора. |
| **LOW-4** (`clear_history` считает WAV, а не записи) | Не менялось. |
| **LOW-5** (Escape не отменяет уже начавшуюся вставку) | README уточнён (в трёх местах): «Escape отменяет запись/распознавание; уже начавшуюся вставку отменить нельзя». UI-строка настроек осталась с прежней формулировкой (не переводилась в этом этапе). |
| Компиляция/линковка MSVC, `transcribe-cpp`/Vulkan, NSIS, portable | **Подтверждено CI** в `50615478406` на `818ec65`: установщик 17 173 611 Б, `handy.exe` PE32+ x86-64 (32 991 232 Б), portable ZIP 33 380 435 Б; `--list-devices` показывает CPU AMD EPYC 7763; распознавание 3 клипов на CPU прошло (1,00 / 5,94 / 4,07 с; в `50614035090` было 1,03 / 4,14 / 3,09 с на EPYC 9V74). Новые дефолты `818ec65` (`model_unload_timeout=never`, `lazy_stream_close=true`) добавлены с unit-тестом; их GUI-эффект (постоянная модель в RAM, открытый поток 30 с) не проверялся. |
| Рантайм GUI (онбординг, микрофон, хоткеи, оверлей, вставка, трей, автозапуск, удаление, Vulkan на GPU, WebView2, SmartScreen, чистая Windows) | **Не проверялось**; переносится в ручной чек-лист на реальной Windows 10/11. |

Имена в CI-артефакте — кириллические (`Голос_1.0.0_x64-setup.exe` и т. п.); в
GitHub-релизе GitHub не принимает кириллицу в именах ассетов, поэтому там файлы
опубликованы с ASCII-именами (`Golos-1.0.0-windows-x64-setup.exe`,
`Golos-1.0.0-macos-arm64.zip` и т. д.) с теми же SHA-256; релизный
`SHA256SUMS.txt` использует ASCII-имена.

Обновлённый чек-лист: пункты «запустить workflow», «проверить DLL/portable ZIP»,
«`SHA256SUMS`/docs» и «`publisher`/`copyright`» закрыты в части, доступной без
настольной Windows; пункты про ручную установку, GUI, оверлей, вставку,
онбординг, чистую Windows, подпись и WebView2 остаются открытыми.
