# «Голос» 1.0.0 — локальный голосовой ввод для macOS и Windows x64

Бесплатная офлайн-диктовка на русском: нажали горячую клавишу, сказали текст —
он вставился в активное поле. Без облака, аккаунтов, подписок, телеметрии и
API-ключей. Основано на Handy 0.10.3 (MIT); это не Handy и не связано с его
авторами.

## Файлы релиза

| Файл | Что это | Байт | SHA-256 |
| --- | --- | ---: | --- |
| `Golos-1.0.0-macos-arm64.zip` | macOS 11+ Apple Silicon (arm64), Metal, сборка `818ec65` (новые дефолты скорости) | 15 673 753 | `62f51a0ffc01f8b50591c3389be1229c94fb435eefc536a96b8418cf0f5ce20a` |
| `Golos-1.0.0-macos-x86_64.zip` | macOS Intel (x86_64), CPU, сборка `818ec65` (новые дефолты скорости) | 15 940 188 | `55f70ae4da825e7fa74e2c24b7c358058c4a92b9ee534adee2f9db6a7bbf88ad` |
| `Golos-1.0.0-windows-x64-setup.exe` | Windows 10/11 x64, NSIS-установщик (обычный/portable), сборка `818ec65`, **без подписи**; в CI-артефакте и локальной сборке — `Голос_1.0.0_x64-setup.exe` | 17 173 611 | `e2811359880f9255769072b6bd70325a6996d07d459f647b1888d1f2dacd6329` |
| `Golos-1.0.0-portable-x64.zip` | Windows x64 portable, сборка `818ec65`: распаковать и запустить `handy.exe` | 33 380 435 | `b4a988f64e9fc4f29ada4707163505a738928f220696c5622777287fb9de1a31` |
| `download-models.sh` | загрузка моделей на macOS/Linux | 1 510 | `e349eda693496535ec4ec1654eb083bf9427659b6101f42160abfa5a067d36c3` |
| `download-models.ps1` | загрузка моделей на Windows (PowerShell 5.1+/7) | 6 487 | `a7fcc6c694f204b38ca86740c7c45af26918298a5944e5ea1c841b898db575ec` |
| `golos-windows-smoke-logs.zip` | логи и JSON дымового теста Windows CI (run `50615478406`) | 17 729 | `84b68de05ad5e007f059340e13a9e1305af6a8ef69008dfca92231bc9ed3cc32` |
| `SHA256SUMS.txt` | контрольные суммы всех файлов выше (имена — как в релизе) | 650 | `56928532de32f75bb14dfc4bb60bc8b9b2634913bfb2a89c84d3e9c5cb2b52f8` |

Имена ассетов GitHub-релиза — латиницей: GitHub не принимает кириллицу в именах
файлов релиза (вырезает её). Поэтому `Голос_1.0.0_x64-setup.exe`,
`Голос-arm64.zip` и `Голос-x86_64.zip` из CI-артефактов/локальной сборки
опубликованы как `Golos-1.0.0-…`; содержимое и SHA-256 не менялись. Внутри
архивов приложение называется `Голос.app`, а установщик ставит «Голос».
`SHA256SUMS.txt` в релизе использует латинские имена; в CI-артефакте
`golos-windows-x64` лежит отдельный `SHA256SUMS.txt` с кириллическим
`Голос_1.0.0_x64-setup.exe` (та же сумма).

**Обновление 20.12.2026:** Intel-архив `Golos-1.0.0-macos-x86_64.zip` пересобран
из `818ec65` (ранее опубликованный архив до `818ec65` заменён; новый размер и
SHA-256 — в таблице выше), `SHA256SUMS.txt` пересчитан. Остальные файлы не
менялись.

Проверка на macOS/Linux: `shasum -a 256 -c SHA256SUMS.txt`. На Windows:
`Get-FileHash .\Golos-1.0.0-windows-x64-setup.exe -Algorithm SHA256` (или
`certutil -hashfile … SHA256`) и сравнить с таблицей.

**Модели в архивы не входят.** Parakeet TDT 0.6B v3 Q8_0 — 739 508 576 Б,
SHA-256 `5859f77944efcd8eafa23a6350731960b2b55b2203df51f319665c807d802cc7`;
Whisper Large v3 Turbo Q8_0 (необязательно) — 886 381 728 Б, SHA-256
`257aa7ec9121c22c167d5e2c49e3e76b4ba0e6e27ebc13074eba0a80f8190220`.
Скачать: скриптом из релиза или в разделе «Модель распознавания» приложения.

## Windows x64 — как поставить и пользоваться

1. Скачайте `Golos-1.0.0-windows-x64-setup.exe` (и `SHA256SUMS.txt` для
   проверки хеша).
2. Запустите установщик. Сборка **не подписана**, поэтому SmartScreen покажет
   «Система Windows защитила ваш компьютер»: «Подробнее» → «Выполнить в любом
   случае». Нужен WebView2 (в Windows 11 встроен; на Windows 10 установщик может
   скачать его из интернета).
3. Выберите обычную установку (в `%LOCALAPPDATA%\Голос`, без прав
   администратора, ярлык в меню «Пуск») или Portable (в отдельную папку; данные
   и модели — в `Data\` рядом с `handy.exe`). Либо распакуйте
   `Golos-1.0.0-portable-x64.zip` в любую папку.
4. Модель: в разделе «Модель распознавания» приложения или скриптом:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\download-models.ps1
   # portable-копия: -ModelDir "C:\Голос\Data\models"
   # + Whisper Turbo: -Whisper
   ```

   Обычная установка: модели в `%APPDATA%\ru.golos.app\models\`.
5. Поставьте курсор в поле ввода, нажмите `Ctrl + Space`, скажите фразу и
   нажмите `Ctrl + Space` ещё раз (или удерживайте). Текст вставится, сообщение
   не отправится. `Escape` отменяет запись/распознавание (уже начавшуюся
   вставку отменить нельзя). `Ctrl + Shift + Space` — пост-обработка. Горячие
   клавиши меняются в настройках.
6. Если целевое приложение запущено от администратора, «Голос» тоже нужно
   запускать от администратора (ограничение Windows UIPI); `Shift+Insert` и
   `Ctrl+Shift+V` — альтернативные способы вставки в настройках.

Данные: обычная установка — `%APPDATA%\ru.golos.app\` (настройки
`settings_store.json`, история локально), логи — `%LOCALAPPDATA%\ru.golos.app\logs\`;
portable — `<папка>\Data\` (модели `Data\models\`, логи `Data\logs\`).

## macOS — как поставить

- `Golos-1.0.0-macos-arm64.zip` — Apple Silicon; `Golos-1.0.0-macos-x86_64.zip` —
  Intel. Распакуйте,
  перетащите `Голос.app` в `/Applications`; при карантине:
  `xattr -dr com.apple.quarantine "/Applications/Голос.app"`.
- Выдайте разрешения **Микрофон** и **Универсальный доступ** (Accessibility);
  запись экрана не требуется. Подпись ad-hoc: после пересборки разрешения
  может понадобиться выдать заново.
- Горячая клавиша по умолчанию `Control + Option + Space`.
- Модели: `./download-models.sh` (Parakeet V3; `--whisper` — ещё Whisper Turbo)
  → `~/Library/Application Support/ru.golos.app/models/`, либо через UI.

## Что проверено (и как)

**macOS Intel (x86_64)** — локальная сборка из `818ec65` (новые дефолты
скорости) на Intel MacBook Air 2018 (i5-8210Y, 8 ГБ, macOS 14.8.9):
`bun run tauri build --bundles app` 20.12.2026, 14:53–15:12 MSK (18 мин 4 с),
установлена в `/Applications/Голос.app`. Архив
`Golos-1.0.0-macos-x86_64.zip` — 29 файлов (без AppleDouble), внутри
`Голос.app` (Mach-O x86_64, бинарник `f6e97398…550e5`, ad-hoc + hardened
runtime, `codesign --verify --deep --strict` — valid; распакованная из архива
копия тоже проходит проверку). Приложение запущено: загрузило новые дефолты
(`model_unload_timeout: Never`, `lazy_stream_close: true`); после
записи/отмены worker с моделью остался загружен (процесс жив, RSS ~240–540 МБ),
поток микрофона закрылся через 30 с после остановки записи. CLI на восьми
русских WAV: все `exit 0`, тексты совпали с прежними; 4,88 с → 2,07 с, 15,93 с
→ 6,97 с, 24,2 с → 11,7 с, 32,25 с → 27,07 с, 60,88 с → 29,81 с (CPU, Parakeet
V3; первый прогон `02_medium_15s` пришёлся на замену приложения и дал пустой
JSON — повторный прогон успешен). Мастер первого запуска, микрофон, живая
диктовка и вставка проверялись ранее на сборке до `818ec65`; после обновления
живая вставка не перепроверялась (проверены запуск GUI, загрузка настроек,
запись/отмена, удержание модели и 30-секундный lazy-close потока).

**macOS Apple Silicon (arm64)** — собрано в GitHub Actions на `macos-26`:
первый прогон — [50609388962](https://github.com/curkaniwan-web/golos/actions/runs/50609388962)
(`27f62a0`), после коммита `818ec65` (новые дефолты скорости) архив
пересобран — [50616745891](https://github.com/curkaniwan-web/golos/actions/runs/50616745891)
(9m51s, `success`): артефакт проверен локально — SHA-256 совпал с внутренним
`SHA256SUMS.txt`, Mach-O arm64, линковка
Metal/MetalKit/AVFoundation/CoreAudio, ad-hoc подпись с runtime-флагами,
`codesign --verify --deep --strict` — valid. **Этот
Metal-архив на реальном Apple Silicon не запускался**: скорость с Metal, живая
диктовка и разрешения требуют проверки. При этом `818ec65`/README сообщают о
замерах **другой** сборки — локальной нативной ARM64 без Metal (CPU) — на Apple
M5, macOS 27.2.1: Parakeet V3 4,88 с → 0,36 с, 15,93 с → 1,44 с, 60,88 с →
5,62 с; живая диктовка 21,7 с → 1,54 с + 0,23 с вставки; x86_64 через Rosetta
на том же M5 — 3,16 / 9,71 / 35,58 с. Эти цифры взяты из коммита/README и
независимо не перепроверялись.

**Windows x64** — собрано и проверено в GitHub Actions на `windows-latest`
(облачный Windows Server, **не** настольная Windows 10/11), прогон
[50615478406](https://github.com/curkaniwan-web/golos/actions/runs/50615478406)
(commit `818ec65`): `build` — 12m56s, `smoke` — 45s, оба успешны.
Предыдущий зелёный прогон —
[50614035090](https://github.com/curkaniwan-web/golos/actions/runs/50614035090)
(`242e6af`): 12m24s + 50s.

- Собраны NSIS-установщик (`PE32` NSIS, 32-битная оболочка; приложение внутри
  x64) и portable ZIP; `handy.exe` — `PE32+ x86-64` (32 991 232 Б),
  `CompanyName`/`ProductName`/`FileDescription` = «Голос», версия 1.0.0,
  `publisher`/`copyright` прописаны.
- Portable ZIP распакован и проверен: 25 элементов, 22 DLL (app-local VC++
  runtime `msvcp140*`, `vcruntime140*`, `vcomp140*`; `transcribe.dll`;
  `ggml.dll`, `ggml-base.dll`, `ggml-vulkan.dll`, 9 модулей `ggml-cpu-*.dll`),
  `resources\models\silero-vad-v6.2-F32.gguf` (1 241 056 Б), маркер `portable`.
- В smoke-прогоне установщик тихо установлен в portable-режиме
  (`/S /PORTABLE`), состав установленной папки проверен
  (`Portable install layout OK: 9 ggml-cpu-*.dll modules, VC++ runtime +
  transcribe/ggml DLLs present`), модель Parakeet V3 взята из кэша CI
  (`OK (already present)`), SHA-256 проверен скриптом `download-models.ps1`.
- `--list-devices`: `index=0 kind=cpu name=AMD EPYC 7763 64-Core Processor`;
  `--list-models --json`: 83 модели, Parakeet V3 установлена (705 МБ).
- Офлайн-распознавание трёх русских WAV через `handy.exe --transcribe-file … --json`
  (CPU, `bound_backend=CPU`, дефолты: язык `ru`, словарь 19 терминов,
  `translate_to_english=false`):

| Клип | Аудио | Распознавание | RTF | Итог |
| --- | ---: | ---: | ---: | --- |
| `01_short_5s.wav` | 4,88 с | 1,00 с | 4,87× | «Открой настройки и проверь, какая модель распознавания речи выбрана сейчас по умолчанию.» |
| `05_mixed_terms.wav` | 28,89 с | 5,94 с | 4,86× | все 9 терминов (Codex, DeepSeek Harness, React, TypeScript, MCP, TradingView, Binance, Bybit, Life in Lines) на месте, переводов нет |
| `07_translation_trap.wav` | 20,99 с | 4,07 с | 5,16× | «Лига Роботов» и «Delta IS» сохранены, текст полностью по-русски, без перевода |

Полные тексты и логи — в `golos-windows-smoke-logs.zip` и
[`docs/WINDOWS_REPORT.md`](https://github.com/curkaniwan-web/golos/blob/main/docs/WINDOWS_REPORT.md).
В предыдущем прогоне (`50614035090`) на AMD EPYC 9V74 было 1,03 / 4,14 /
3,09 с (4,72× / 6,97× / 6,79×) — разброс хостед-раннеров; проверяются тексты и
коды возврата, не тайминги.

Первый прогон Windows CI
([50611605573](https://github.com/curkaniwan-web/golos/actions/runs/50611605573))
собрал установщик, но smoke упал из-за ошибки тестового скрипта: `handy.exe` —
GUI-subsystem, и `& $exe` в PowerShell не ждёт его завершения. Исправлено в
`242e6af` (`Start-Process -Wait -PassThru` с перенаправлением вывода), тогда же
`SHA256SUMS.txt` переведён в UTF-8 и добавлена проверка DLL в установке.

## Честные ограничения

- **Интерактивный GUI на реальной Windows 10/11 не проверялся**: окно и
  оверлей, мастер первого запуска, разрешение микрофона, `Ctrl+Space`/хук
  HandyKeys, перетаскивание панели, трей, вставка в Codex/ChatGPT/Word/браузер,
  автозапуск, удаление, SmartScreen, WebView2, обычная установка в
  `%LOCALAPPDATA%\Голос` (в CI проверена только portable), а также запуск на
  «чистой» Windows без системного VC++ Redistributable и Vulkan на реальной
  видеокарте. Проверено: сборка, установка, состав DLL, CLI-распознавание и
  настройки по умолчанию.
- **Новые дефолты скорости (`818ec65`) на Windows в GUI не проверялись**:
  модель теперь не выгружается из памяти (`model_unload_timeout = never`),
  поток микрофона остаётся открытым 30 с между диктовками
  (`lazy_stream_close = true`), поэтому расход RAM выше (модель постоянно в
  памяти), а смена микрофона/устройства в первые 30 с не проверялась.
  CLI-тест Windows эти дефолты по существу не покрывает; есть unit-тест
  `default_settings_keep_model_and_stream_warm`. На Intel Mac загрузка
  `Never`/`true`, удержание модели после отмены записи и закрытие потока через
  30 с проверены по логу; смена микрофона в первые 30 с — нет.
- **Позиция панели на Windows не сохраняется** между запусками/показами: панель
  можно перетаскивать во время показа, но при следующем показе она возвращается
  к позиции по умолчанию (на macOS позиция запоминается).
- **Подписи нет** (SmartScreen); portable-страница выбора режима NSIS — на
  английском; для Windows 10 без WebView2 может понадобиться интернет при
  установке; автообновление отключено.
- **Windows ARM64 и MSI не собираются.** Windows-поддержка — x64, NSIS +
  portable ZIP.
- Вставка в приложения от администратора требует запуска «Голоса» от
  администратора. `Escape` отменяет запись/распознавание, но не уже начавшуюся
  вставку.
- Скорость на реальном ноутбуке Windows и на GPU/Vulkan не измерялась (в CI —
  CPU AMD EPYC). На Intel Mac Whisper Turbo для живой диктовки непригоден
  (194 с на 4,9 с, сборка до `818ec65`). Parakeet на Intel: живая диктовка до
  `818ec65` — 4,88 с → 2,8 с; после обновления CLI — 4,88 с → 2,07 с, 15,93 с →
  6,97 с, 24,2 с → 11,7 с, 32,25 с → 27,07 с, 60,88 с → 29,81 с (тексты
  совпали с прежними).
- Провенанс сборок: Windows ([`50615478406`](https://github.com/curkaniwan-web/golos/actions/runs/50615478406)),
  macOS arm64 ([`50616745891`](https://github.com/curkaniwan-web/golos/actions/runs/50616745891))
  и macOS Intel (локальная сборка 20.12.2026, 14:53–15:12 MSK) — все из
  `818ec65` (с новыми дефолтами скорости); Intel-архив в релизе заменён на
  пересобранный. Замеры M5 в README — для локальной нативной ARM64
  CPU-сборки, не для опубликованного Metal-архива; нами независимо не
  перепроверялись. Тег `v1.0.0` указывает на финальный коммит с документацией
  поверх `818ec65`.

## Ссылки

- Репозиторий и исходники: <https://github.com/curkaniwan-web/golos>
- Отчёт по Windows (что сделано, CI, ограничения, чек-лист ручной проверки):
  [`docs/WINDOWS_REPORT.md`](https://github.com/curkaniwan-web/golos/blob/main/docs/WINDOWS_REPORT.md)
- Аудит совместимости: [`docs/WINDOWS_AUDIT.md`](https://github.com/curkaniwan-web/golos/blob/main/docs/WINDOWS_AUDIT.md)
- Сборка/дымовой тест: [`docs/WINDOWS_CI.md`](https://github.com/curkaniwan-web/golos/blob/main/docs/WINDOWS_CI.md)
- Модели и замеры: [`docs/MODEL_TESTS.md`](https://github.com/curkaniwan-web/golos/blob/main/docs/MODEL_TESTS.md)
- Лицензия MIT (Handy © cjpais и участники); модели: Parakeet TDT 0.6B v3 —
  CC-BY-4.0 (NVIDIA), Whisper Large v3 Turbo — MIT (OpenAI).

Если что-то на Windows не работает — пришлите, пожалуйста, версию Windows,
текст ошибки и логи из `%LOCALAPPDATA%\ru.golos.app\logs\` (обычная установка)
или `Data\logs\` (portable): это поможет закрыть оставшиеся пункты ручного
чек-листа.
