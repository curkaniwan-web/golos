# «Голос» 1.0.0 — локальный голосовой ввод для macOS и Windows x64

Бесплатная офлайн-диктовка на русском: нажали горячую клавишу, сказали текст —
он вставился в активное поле. Без облака, аккаунтов, подписок, телеметрии и
API-ключей. Основано на Handy 0.10.3 (MIT); это не Handy и не связано с его
авторами.

## Файлы релиза

| Файл | Что это | Байт | SHA-256 |
| --- | --- | ---: | --- |
| `Голос-arm64.zip` | macOS 11+ Apple Silicon (arm64), Metal | 15 674 043 | `90412639848524aabbcf4d0e588102f275d42fd2bd5420b2f942b0356df16ff8` |
| `Голос-x86_64.zip` | macOS Intel (x86_64), CPU | 15 948 946 | `1014dee6ecf753eb1f22b6776605df7e81aa1dba0bdcc5a3cd17eae6834e78c` |
| `Голос_1.0.0_x64-setup.exe` | Windows 10/11 x64, NSIS-установщик (обычный/portable), **без подписи** | 17 173 584 | `6687f8b1a38489a2d491948a5a33579752e509f978c855de393740198235ba6d` |
| `Golos-1.0.0-portable-x64.zip` | Windows x64 portable: распаковать и запустить `handy.exe` | 33 380 034 | `667ede1e26556f60c5defa1dc1a3b13b0c1a2863de4e2e364b76f80d807fade0` |
| `download-models.sh` | загрузка моделей на macOS/Linux | 1 510 | `e349eda693496535ec4ec1654eb083bf9427659b6101f42160abfa5a067d36c3` |
| `download-models.ps1` | загрузка моделей на Windows (PowerShell 5.1+/7) | 6 487 | `a7fcc6c694f204b38ca86740c7c45af26918298a5944e5ea1c841b898db575ec` |
| `golos-windows-smoke-logs.zip` | логи и JSON дымового теста Windows CI | 17 782 | `e96a0d6ae4b6fad4e6ac4d1d38e4c75a3e7be866c011e3c3068c13ddaf481d96` |
| `SHA256SUMS.txt` | контрольные суммы всех файлов выше | 633 | — |

Проверка на macOS/Linux: `shasum -a 256 -c SHA256SUMS.txt`. На Windows:
`Get-FileHash .\Голос_1.0.0_x64-setup.exe -Algorithm SHA256` (или
`certutil -hashfile … SHA256`) и сравнить с таблицей.

**Модели в архивы не входят.** Parakeet TDT 0.6B v3 Q8_0 — 739 508 576 Б,
SHA-256 `5859f77944efcd8eafa23a6350731960b2b55b2203df51f319665c807d802cc7`;
Whisper Large v3 Turbo Q8_0 (необязательно) — 886 381 728 Б, SHA-256
`257aa7ec9121c22c167d5e2c49e3e76b4ba0e6e27ebc13074eba0a80f8190220`.
Скачать: скриптом из релиза или в разделе «Модель распознавания» приложения.

## Windows x64 — как поставить и пользоваться

1. Скачайте `Голос_1.0.0_x64-setup.exe` (и `SHA256SUMS.txt` для проверки хеша).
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

- `Голос-arm64.zip` — Apple Silicon; `Голос-x86_64.zip` — Intel. Распакуйте,
  перетащите `Голос.app` в `/Applications`; при карантине:
  `xattr -dr com.apple.quarantine "/Applications/Голос.app"`.
- Выдайте разрешения **Микрофон** и **Универсальный доступ** (Accessibility);
  запись экрана не требуется. Подпись ad-hoc: после пересборки разрешения
  может понадобиться выдать заново.
- Горячая клавиша по умолчанию `Control + Option + Space`.
- Модели: `./download-models.sh` (Parakeet V3; `--whisper` — ещё Whisper Turbo)
  → `~/Library/Application Support/ru.golos.app/models/`, либо через UI.

## Что проверено (и как)

**macOS Intel (x86_64)** — собрано и проверено вживую на Intel MacBook Air 2018
(i5-8210Y, 8 ГБ, macOS 14.8.9): запуск приложения, мастер первого запуска,
микрофон, живая диктовка, CLI. `Голос-x86_64.zip` — из этой локальной сборки.

**macOS Apple Silicon (arm64)** — собрано в GitHub Actions
([run 50609388962](https://github.com/curkaniwan-web/golos/actions/runs/50609388962),
`macos-26`, commit `27f62a0`): Mach-O arm64, линковка Metal/MetalKit/AVFoundation/
CoreAudio, ad-hoc подпись с runtime-флагами, `codesign --verify --deep --strict`
проходит. **На реальном Apple Silicon не запускалось**: скорость с Metal,
живая диктовка и разрешения требуют проверки.

**Windows x64** — собрано и проверено в GitHub Actions на `windows-latest`
(облачный Windows Server, **не** настольная Windows 10/11), прогон
[50614035090](https://github.com/curkaniwan-web/golos/actions/runs/50614035090)
(commit `242e6af`): `build` — 12m24s, `smoke` — 50s, оба успешны.

- Собраны NSIS-установщик (`PE32` NSIS, 32-битная оболочка; приложение внутри
  x64) и portable ZIP; `handy.exe` — `PE32+ x86-64` (32 991 232 Б),
  `CompanyName`/`ProductName`/`FileDescription` = «Голос», версия 1.0.0,
  `publisher`/`copyright` прописаны.
- Portable ZIP распакован и проверен: 25 элементов, 22 DLL (app-local VC++
  runtime `msvcp140*`, `vcruntime140*`, `vcomp140*`; `transcribe.dll`;
  `ggml.dll`, `ggml-base.dll`, `ggml-vulkan.dll`, 9 модулей `ggml-cpu-*.dll`),
  `resources\models\silero-vad-v6.2-F32.gguf` (1 241 056 Б), маркер `portable`.
- В smoke-прогоне установщик тихо установлен в portable-режиме
  (`/S /PORTABLE`), состав установленной папки проверен (DLL на месте),
  Parakeet V3 скачан `download-models.ps1` с проверкой SHA-256.
- `--list-devices`: `index=0 kind=cpu name=AMD EPYC 9V74 80-Core Processor`;
  `--list-models --json`: Parakeet V3 установлена (705 МБ).
- Офлайн-распознавание трёх русских WAV через `handy.exe --transcribe-file … --json`
  (CPU, `bound_backend=CPU`, дефолты: язык `ru`, словарь 19 терминов,
  `translate_to_english=false`):

| Клип | Аудио | Распознавание | RTF | Итог |
| --- | ---: | ---: | ---: | --- |
| `01_short_5s.wav` | 4,88 с | 1,03 с | 4,72× | «Открой настройки и проверь, какая модель распознавания речи выбрана сейчас по умолчанию.» |
| `05_mixed_terms.wav` | 28,89 с | 4,14 с | 6,97× | все 9 терминов (Codex, DeepSeek Harness, React, TypeScript, MCP, TradingView, Binance, Bybit, Life in Lines) на месте, переводов нет |
| `07_translation_trap.wav` | 20,99 с | 3,09 с | 6,79× | «Лига Роботов» и «Delta IS» сохранены, текст полностью по-русски, без перевода |

Полные тексты и логи — в `golos-windows-smoke-logs.zip` и
[`docs/WINDOWS_REPORT.md`](https://github.com/curkaniwan-web/golos/blob/main/docs/WINDOWS_REPORT.md).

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
  CPU AMD EPYC 9V74). На Intel Mac Whisper Turbo для живой диктовки непригоден
  (194 с на 4,9 с); Parakeet: 4,88 с → 2,8 с (замеры на Intel Mac).
- Windows-артефакты собраны из `242e6af`; macOS — из более ранних коммитов
  (`27f62a0` и локальной сборки Intel). Windows-правки не меняют поведение
  macOS, кроме текстов интерфейса; тег `v1.0.0` указывает на финальный коммит с
  документацией.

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
