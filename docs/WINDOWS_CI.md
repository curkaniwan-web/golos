# Windows x64 CI — «Голос»

How «Голос» is built and smoke-tested for 64-bit Windows in GitHub Actions.

- Workflow: [`.github/workflows/build-windows.yml`](../.github/workflows/build-windows.yml)
- Actions page (run history / manual **Run workflow** button):
  `https://github.com/curkaniwan-web/golos/actions/workflows/build-windows.yml`
  *(placeholder — replace with the run URL once the first run exists)*
- Model downloader: [`scripts/download-models.ps1`](../scripts/download-models.ps1)
- App icon: [`src-tauri/icons/icon.ico`](../src-tauri/icons/icon.ico)

The Windows build is unsigned and uses **no repository secrets**: no Azure
trusted-signing-cli, no `signCommand`, no updater artifacts. Everything runs on
`windows-latest` hosted runners.

## Triggers

| Trigger | Effect |
| --- | --- |
| `push` to `main` | Rebuild + smoke test |
| `workflow_dispatch` | Manual rebuild + smoke test (Actions → Build Windows (x64) → Run workflow) |

`concurrency` group `build-windows-${{ github.ref }}` with
`cancel-in-progress: true`: a newer push/manual run cancels an in-flight run on
the same ref. `permissions: contents: read` only.

## Jobs

### 1. `build` — Build «Голос» x64 (windows-latest, 90 min timeout)

Mirrors the proven upstream Handy Windows recipe (pristine copy in
`Golos/.github/workflows/build.yml`), without the upstream tauri-action/signing
steps:

1. Checkout, enable Windows long paths (`LongPathsEnabled=1`, `core.longpaths`).
2. Setup Bun (`oven-sh/setup-bun@v2`, latest) and stable Rust
   (`x86_64-pc-windows-msvc`); cache Rust with `swatinem/rust-cache@v2`
   (`key: windows-x64-golos-v1`, `workspaces: ./src-tauri -> target`).
3. Install Vulkan SDK `1.4.309.0` (`humbletim/install-vulkan-sdk@v1.2`,
   `cache: true`).
4. Install `spirv-headers:x64-windows` with vcpkg and add
   `<VCPKG_INSTALLATION_ROOT>/installed/x64-windows` to `CMAKE_PREFIX_PATH`
   (ggml-vulkan's configure needs `SPIRV-HeadersConfig.cmake`).
5. Locate the Visual Studio x64 VC++ redist dirs (CRT + OpenMP) via `vswhere`
   and export `HANDY_VC_REDIST_DIRS`. `src-tauri/build.rs` copies
   `msvcp140*`, `vcruntime140*`, `vcomp140*` into `src-tauri/transcribe-libs/`,
   so the packaged app carries the VC++ runtime app-locally.
6. `bun install --frozen-lockfile`; if that fails on a Windows lockfile quirk,
   the step emits a warning and retries with plain `bun install` (upstream
   behaviour) instead of stalling.
7. Preflight check: `bundle.windows.signCommand` is **absent** (fails fast with
   a clear message otherwise), NSIS template + icon exist, prints product name,
   version, NSIS languages.
8. `bun run tauri build --bundles nsis` from the repo root (no `--`; host target
   x64; NSIS only — no MSI/WiX).
9. Verify outputs (see below) and package `release-assets/`:
   - the NSIS installer(s) from `bundle/nsis/*.exe`,
   - a portable zip `Golos-<version>-portable-x64.zip` made by silently
     installing `/S /PORTABLE /D=<temp dir>` (best effort: if this fails the
     installer is still uploaded; see job log for the warning),
   - `SHA256SUMS.txt`.
10. Upload artifact **`golos-windows-x64`** (30 days): installer, portable zip,
    `SHA256SUMS.txt`.

`env: CMAKE_POLICY_VERSION_MINIMUM: "3.5"` is set workflow-wide for the older
ggml/transcribe-cpp CMake projects.

### 2. `smoke` — CLI smoke test (windows-latest, 45 min timeout, `needs: build`)

Runs only after `build` finished (i.e. the artifact already exists, so a smoke
failure never loses the installer).

1. Checkout + install the same Vulkan SDK (`1.4.309.0`, `cache: true`). The x64
   package ships dynamic transcribe/ggml-vulkan DLLs, so the smoke runner must
   have the Vulkan loader/runtime available just like the build runner.
2. Download artifact `golos-windows-x64` and cache the Parakeet V3 model at
   `smoke-run/Data/models` (keyed by the pinned model SHA-256, so the 705 MB
   download only happens on a cache miss).
3. Silent portable install:
   `Start-Process <installer>.exe -ArgumentList @('/S','/PORTABLE','/D=<workspace>\smoke-run') -Wait`.
   Verifies `smoke-run\handy.exe` and the `portable` marker file
   (`Handy Portable Mode`).
4. Download the pinned Parakeet V3 model into the portable data dir using the
   shipped script:
   `pwsh -NoProfile -ExecutionPolicy Bypass -File scripts/download-models.ps1 -ModelDir <workspace>\smoke-run\Data\models`.
5. Run the built binary headlessly against the committed test audio in
   `testdata/audio/` and assert the results (details below).
6. Always upload artifact **`golos-windows-smoke-logs`** (30 days): stdout JSON,
   stderr logs and device/model listings from `smoke-logs/`, plus
   `smoke-run\Data\logs\` when present.

## Build outputs and artifact paths

Inside the repo checkout on the runner:

| Item | Path |
| --- | --- |
| Built executable | `src-tauri/target/release/handy.exe` |
| NSIS installer (expected name) | `src-tauri/target/release/bundle/nsis/Голос_1.0.0_x64-setup.exe` |
| Staged DLLs | `src-tauri/transcribe-libs/*.dll` |
| Uploaded Windows artifact | `golos-windows-x64` → installer, `Golos-1.0.0-portable-x64.zip`, `SHA256SUMS.txt` |
| Uploaded smoke logs artifact | `golos-windows-smoke-logs` |

The installer filename is derived from `productName` + version + arch and can
change with those config values — always use the `bundle/nsis/*.exe` glob and
the uploaded artifact listing rather than hard-coding it.

### Why `handy.exe`?

`productName` is `Голос` (installer name, shortcuts, install folder, NSIS
`Name`), but the binary comes from Cargo and stays `handy.exe` — same pattern as
the proven upstream audit (`handy.exe --list-devices`). The custom NSIS template
sets `MAINBINARYNAME "{{main_binary_name}}"`, which resolves to `handy`.
No `mainBinaryName` override is needed in `tauri.conf.json`.

### Raw `target/release/handy.exe` is NOT standalone

`src-tauri/target/release/handy.exe` only runs in place if you make its install
layout available; the frontend (`dist/`) is embedded in the exe, but everything
else is external:

- the x64 transcribe/ggml backend DLLs and the app-local VC++ runtime
  (`msvcp140.dll`, `vcruntime140.dll`, `vcomp140.dll`, …) that live in
  `src-tauri/transcribe-libs/` after the build (copied next to the exe by the
  installer),
- the `resources\` directory next to the exe: VAD model
  (`resources\models\silero-vad-v6.2-F32.gguf`), tray icons, sounds,
  `default_settings.json`.

`src-tauri/tauri.windows.conf.json` ships `transcribe-libs` → install root and
`resources` → `resources\`. So run the **installed** app or the portable
extract. To test a raw build without installing, copy `handy.exe`,
`src-tauri\transcribe-libs\*` and `src-tauri\resources` (as `resources\`) into one
folder and run from there. Missing backend DLLs typically fail at process start
or model load.

## Installed layout, paths and portable mode

NSIS template: `src-tauri/nsis/installer.nsi` (unchanged upstream template;
supports normal install and `/PORTABLE` mode).

| What | Normal install (default `currentUser`) | Portable install |
| --- | --- | --- |
| Install dir | `%LOCALAPPDATA%\Голос` | folder chosen at install time, portable zip root, or `/D=<dir>` (silent default without `/D`: `%USERPROFILE%\Desktop\Голос`) |
| Exe | `<installDir>\handy.exe` | `<installDir>\handy.exe` |
| App data dir | `%APPDATA%\ru.golos.app` | `<installDir>\Data` |
| Models | `%APPDATA%\ru.golos.app\models` | `<installDir>\Data\models` |
| Settings store | `%APPDATA%\ru.golos.app\settings_store.json` | `<installDir>\Data\settings_store.json` |
| Logs | `%LOCALAPPDATA%\ru.golos.app\logs\` | `<installDir>\Data\logs\` |
| Marker | — | `<installDir>\portable` (contents `Handy Portable Mode`) |

- `ru.golos.app` is the Tauri `identifier` (`bundle.windows` is Tauri's bundle
  section); portable mode is detected by the `portable` marker file next to
  `handy.exe` (see `src-tauri/src/portable.rs`), which redirects app data,
  logs, settings and the Hugging Face cache into `<installDir>\Data`.
- Default settings on a fresh profile: `selected_language = "ru"`,
  `selected_model` = pinned Parakeet V3 (`handy-computer/parakeet-tdt-0.6b-v3-gguf/parakeet-tdt-0.6b-v3-Q8_0.gguf`),
  the 19-term `custom_words` dictionary, `translate_to_english = false`.
- The silent portable install used by CI is:
  `Start-Process <installer>.exe -ArgumentList @('/S','/PORTABLE','/D=<dir>') -Wait`
  (pre-create `<dir>`; NSIS `/D=` must be the last argument and is not quoted).

## Model downloader (`scripts/download-models.ps1`)

PowerShell mirror of `scripts/download-models.sh` (Windows PowerShell 5.1+ and
PowerShell 7+):

```powershell
# Parakeet V3 → %APPDATA%\ru.golos.app\models (installed app)
.\scripts\download-models.ps1

# Parakeet V3 + optional Whisper Large v3 Turbo
.\scripts\download-models.ps1 -Whisper

# Portable install: data/models next to the app
.\scripts\download-models.ps1 -ModelDir .\Data\models
```

- Downloads from the same pinned Hugging Face revision URLs and verifies the
  exact SHA-256 from `docs/MODEL_TESTS.md`; uses `.part` + atomic move, deletes
  a bad `.part`, and skips files whose SHA-256 already matches.
- Uses `curl.exe` when present (Windows 10 1803+), otherwise
  `Invoke-WebRequest`; enables TLS 1.2 explicitly for Windows PowerShell 5.1.
- Destination precedence: `-ModelDir` → `$env:GOLOS_MODEL_DIR` →
  `%APPDATA%\ru.golos.app\models`.
- Models are **not** bundled in the installer/zip; the app downloads them on
  first use from the UI, or you can pre-seed them with this script.

Pinned models:

| Model | File | Bytes | SHA-256 |
| --- | --- | --- | --- |
| Parakeet TDT 0.6B v3 Q8_0 | `parakeet-tdt-0.6b-v3-Q8_0.gguf` | 739,508,576 | `5859f77944efcd8eafa23a6350731960b2b55b2203df51f319665c807d802cc7` |
| Whisper Large v3 Turbo Q8_0 | `whisper-large-v3-turbo-Q8_0.gguf` | 886,381,728 | `257aa7ec9121c22c167d5e2c49e3e76b4ba0e6e27ebc13074eba0a80f8190220` |

## Smoke test details

The `smoke` job drives the actual installed binary (portable layout, defaults
for a fresh profile) with the Parakeet V3 model:

```text
handy.exe --list-devices
handy.exe --list-models --json
handy.exe --transcribe-file testdata/audio/01_short_5s.wav  --model <pinned Parakeet id> --json
handy.exe --transcribe-file testdata/audio/05_mixed_terms.wav --model <pinned Parakeet id> --json
handy.exe --transcribe-file testdata/audio/07_translation_trap.wav --model <pinned Parakeet id> --json
```

where `<pinned Parakeet id>` is
`handy-computer/parakeet-tdt-0.6b-v3-gguf/parakeet-tdt-0.6b-v3-Q8_0.gguf`.
Stdout JSON and stderr logs are saved to `smoke-logs/` and uploaded.

Assertions (keyword-based so minor ASR/backend variance does not fail the
build, but translation or a broken dictionary does):

- `--list-devices` exits 0 and reports a CPU device (`kind=cpu`). The runner has
  no GPU, so CPU is expected; Vulkan is optional. `--list-models --json` exits 0
  and reports the Parakeet V3 model installed (`id`, `is_downloaded`).
- `01_short_5s.wav`: contains «Открой настройки», «модель распознавания речи»,
  «по умолчанию»; ≥40 Cyrillic letters.
- `05_mixed_terms.wav`: contains «Сегодня мы обсудим»; at least 8 of the 9
  dictionary terms `Codex`, `DeepSeek Harness`, `React`, `TypeScript`, `MCP`,
  `TradingView`, `Binance`, `Bybit`, `Life in Lines` (one stray ASR slip is
  tolerated); ≥120 Cyrillic letters.
- `07_translation_trap.wav`: contains «не переводим этот текст на английский»,
  «Пользователь диктует по-русски», «осталась на русском языке»; names «Лига
  Роботов» and «Delta IS»; no English translation (`we do not translate`,
  `do not translate`); ≥150 Cyrillic letters.

Expected product output (measured on the macOS x86_64 CPU build, Russian +
19-term dictionary; see [MODEL_TESTS.md](MODEL_TESTS.md) §9):

- **01**: «Открой настройки и проверь, какая модель распознавания речи выбрана
  сейчас по умолчанию.» (CER/WER 0)
- **05**: «Сегодня мы обсудим, как Codex и DeepSeek Harness помогают писать
  код. Я открыл Claude Code и попросил собрать компонент на React и TypeScript.
  Потом мы добавили анимации в Remotion, проверили JavaScript и Python, а также
  экспортировали иконки SVG. Изменения я запушил в GitHub, описал App и
  подключил MCP. Для аналитики рынка используем TradingView и Pine Script, а
  сделки тестируем на Binance и Bybit. Отдельно в списке есть Delta IS, Лига
  Роботов и проект Life in Lines.» (18/19 terms; the only slip is API → "App")
- **07**: «Мы не переводим этот текст на английский. Дословный перевод здесь
  только запутает. Лига Роботов является названием школы, а не фразой про
  роботов. Delta IS является именем компания, а не английским предложением.
  Пользователь диктует по-русски, и в тексте должны остаться русские слова, а
  не их перевод. Проверь, что фраза жди ответа осталась на русском языке.»
  (both names intact, fully Russian; minor grammar/colon differences)

No latency/RTF thresholds are asserted — hosted Windows runners are CPU-only
and timings vary. A passing run ends with
`CLI smoke test passed: 01_short_5s, 05_mixed_terms and 07_translation_trap transcribed with Parakeet V3 and product default settings (ru + 19-term dictionary).`
A failing run prints `SMOKE FAILURES:` with every broken assertion (phrases,
terms, Cyrillic counts, exit codes) and fails the step; the installer artifact
from `build` is unaffected.

## Required `tauri.conf.json` state for Windows

The workflow expects (`src-tauri/tauri.conf.json`):

- **No `bundle.windows.signCommand`** — the preflight step fails fast if it is
  present. (The old Handy config referenced Azure trusted-signing-cli/`sign.cmd`,
  which this repo does not ship and this build is unsigned.)
- `bundle.windows.nsis` present:
  - `"template": "nsis/installer.nsi"` (custom portable-capable template),
  - `"installerIcon": "icons/icon.ico"`,
  - `"languages": ["Russian", "English"]`.
- `bundle.icon` includes `"icons/icon.ico"` (used for the installer/app icon),
  along with the existing PNG/ICNS entries.
- `bundle.targets` can stay `"all"` — CI passes `--bundles nsis` explicitly and
  never builds MSI/WiX.
- `createUpdaterArtifacts: false` and empty updater endpoints (no updater
  signing keys here).

Optional/left at defaults: `bundle.windows.installMode` (default `currentUser`;
the custom template handles normal vs portable via its own page/`/PORTABLE`),
`bundle.windows.webviewInstallMode` (default `downloadBootstrapper`),
`bundle.windows.allowDowngrades`, and `mainBinaryName` (leave unset → the exe
stays `handy.exe`).

## App icon (`src-tauri/icons/icon.ico`)

Generated from `brand/golos-icon-1024.png` (1024×1024 RGBA) with Pillow
(12.3.0): seven RGBA PNG-compressed icon frames at **16, 24, 32, 48, 64, 128,
256** px, each resized directly from the master with Lanczos. `file` reports
`MS Windows icon resource - 7 icons, 16x16 with PNG image data...`. It is used
by NSIS (`installerIcon`) and the Windows executable (`bundle.icon`).

Regenerate (from the repo root, with a Python that has Pillow):

```python
from PIL import Image
master = Image.open("brand/golos-icon-1024.png").convert("RGBA")
sizes = [16, 24, 32, 48, 64, 128, 256]
frames = [master.resize((s, s), Image.Resampling.LANCZOS) for s in sizes]
frames[-1].save(
    "src-tauri/icons/icon.ico", format="ICO", sizes=[(s, s) for s in sizes],
    append_images=frames[:-1],
)
```

## Caveats and troubleshooting

- **Unsigned build**: no code signing / no timestamping. Windows SmartScreen
  shows "Windows protected your PC" on first run of the downloaded installer or
  portable exe → **More info → Run anyway**. Corporate policy may block unsigned
  executables; that is a trust/deployment issue, not a build failure.
- **No auto-update**: updater endpoints are empty and updater artifacts are not
  created; update by installing a newer artifact over the old version.
- **Artifact retention**: 30 days. Download `golos-windows-x64` from the Actions
  run before it expires, or rebuild with `workflow_dispatch`.
- **No GPU on GitHub runners**: the x64 build compiles and ships the Vulkan
  backend (Vulkan SDK + SPIRV-Headers are required at build time), but
  transcription in CI runs on CPU. `--list-devices` should show `kind=cpu`; if
  the Vulkan loader/ICD is unavailable on a machine, the app falls back to CPU.
- **Vulkan loader on the smoke runner**: the SDK step is duplicated in `smoke`
  because the x64 app dynamically loads Vulkan-related DLLs; without it the
  installed exe may fail to initialize devices/backends on a clean runner.
- **Installer/zip naming**: expected `Голос_1.0.0_x64-setup.exe` and
  `Golos-1.0.0-portable-x64.zip` (repo name `golos` lives in the path; the
  portable zip name is ASCII on purpose). Both are inside the
  `golos-windows-x64` artifact, with `SHA256SUMS.txt`.
- **Portable zip best effort**: `build` silently installs the installer
  `/S /PORTABLE /D=<temp>` into `RUNNER_TEMP\golos-portable` and zips it. If
  that step warns/fails, the installer is still uploaded; grab the installer and
  choose Portable in its UI (or run `/S /PORTABLE /D=<dir>` yourself).
- **NSIS languages**: `["Russian", "English"]` selects NSIS/Tauri built-in page
  languages; some strings hard-coded in the custom template (install-type page
  etc.) remain English. The installer's default language follows the OS locale.
- **WebView2**: default `downloadBootstrapper` needs internet on a target
  machine without WebView2 (Windows 11 and current Windows 10 usually have it).
  For offline deployment configure `bundle.windows.webviewInstallMode`
  (`embedBootstrapper` or `offlineInstaller`), which enlarges the installer.
- **Build time**: first run is the long pole (Rust + ggml/transcribe-cpp C++ +
  Vulkan backend + NSIS, roughly 20–40 min; cached Rust shorter). `timeout-minutes`
  is 90 for `build`, 45 for `smoke`.
- **Model size**: Parakeet V3 is ~705 MB; CI caches it across smoke runs by
  SHA-256 key. A cache miss downloads it from Hugging Face on the runner.
- **If the build fails**:
  - CMake error about `SPIRV-HeadersConfig.cmake` → SPIRV-Headers/Vulkan SDK
    steps.
  - `src-tauri/transcribe-libs` has no DLLs / `build.rs` panics about
    `msvcp140.dll` → `HANDY_VC_REDIST_DIRS` (vswhere VS redist lookup).
  - Preflight error `bundle.windows.signCommand is set` → remove it from
    `tauri.conf.json`.
  - NSIS silent install non-zero → read install log (NSIS `/S` is quiet; check
    WebView2 bootstrapper/antivirus on the runner).
  - Smoke failure → download `golos-windows-smoke-logs`; `*.err.txt` has stderr
    (backend/model load), `*.json` the structured result (`text`,
    `bound_backend`, `load_ms`). Check `--list-devices` output first.
- **Not built**: MSI/WiX, Windows ARM64, signing, auto-update artifacts.
  Windows ARM64 would need a separate aarch64 workflow (upstream uses clang-cl,
  static ggml, `-DGGML_NATIVE=OFF -DGGML_OPENMP=OFF`); out of scope here.
