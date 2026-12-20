# NOTICE / Атрибуция

«Голос» — независимая адаптация приложения **Handy** (https://github.com/cjpais/Handy),
распространяемого по лицензии MIT. Исходный код Handy, включая `LICENSE`, сохранён
в этом репозитории; авторские права и разрешительные уведомления остаются в силе.

- Handy: Copyright (c) cjpais and contributors. MIT License. См. `LICENSE`.
- Название, иконка, логотип и оформление «Голоса» созданы для этого проекта и не
  являются бренд-активами Handy. «Голос» не одобрен Handy и не связан с его
  авторами.
- Иконки и графика «Голоса» сгенерированы скриптом `brand/generate_assets.py` в
  корне рабочего каталога проекта; исходники — `brand/`.

## Модели распознавания

Модели не входят в исходный код и не распространяются вместе с `.app`; они
загружаются пользователем из Hugging Face или кладутся в каталог данных.

| Модель | Файл | Лицензия | Источник |
|---|---|---|---|
| Parakeet TDT 0.6B v3 (NVIDIA) | `parakeet-tdt-0.6b-v3-Q8_0.gguf` | CC-BY-4.0 | https://huggingface.co/handy-computer/parakeet-tdt-0.6b-v3-gguf |
| Whisper Large v3 Turbo (OpenAI) | `whisper-large-v3-turbo-Q8_0.gguf` | MIT | https://huggingface.co/handy-computer/whisper-large-v3-turbo-gguf |

GGUF-конвертации подготовлены сообществом Handy (`handy-computer`); исходные
модели принадлежат NVIDIA и OpenAI соответственно. Условия лицензий моделей
применяются к их использованию и распространению.

## Движок и зависимости

- transcribe-cpp 0.6.0 (MIT) — локальный инференс GGUF/GGML.
- Silero VAD (MIT) — детектор речи.
- Tauri 2, React, Vite и другие зависимости — под своими лицензиями; см.
  `Cargo.lock`, `bun.lock` и каталоги зависимостей.
