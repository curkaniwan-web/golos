# Russian/mixed ASR test set for «Голос»

Synthetic test audio + human-readable ground truth used in `docs/MODEL_TESTS.md`.
Generated with macOS `say -v Milena` (ru_RU), 16 kHz mono 16-bit PCM WAV.

```
testdata/
  transcripts/<id>.txt   ground truth, exactly the text fed to `say` (one paragraph per line)
  audio/<id>.wav         16 kHz mono 16-bit PCM, direct from `say --data-format=LEI16@16000`
  manifest.json          durations, word counts, TTS rate, descriptions
  generate_audio.sh      regenerates every .wav from transcripts/ (rate 180, or 160 for 06)
```

| id | duration | what it tests |
|---|---|---|
| `01_short_5s` | 4.88 s | natural Russian dictation, short command-like sentence |
| `02_medium_15s` | 15.93 s | natural Russian dictation, commas + colon |
| `03_long_30s` | 32.25 s | natural Russian technical dictation (VAD, chunks, punctuation) |
| `04_long_60s` | 60.88 s | natural Russian technical dictation (ASR evaluation before release) |
| `05_mixed_terms` | 28.89 s | Russian with the 19 dictionary terms embedded in context |
| `06_pure_terms` | 19.46 s | the 19 terms alone, one per sentence (slower, 160 wpm) |
| `07_translation_trap` | 20.99 s | Russian passage where an English translation would be wrong |
| `08_punctuation` | 24.20 s | punctuation-rich passage (commas, colon, semicolons, ?!, parentheses) |

Dictionary list (19): Codex, DeepSeek Harness, Claude Code, Remotion, React, TypeScript,
JavaScript, Python, SVG, GitHub, API, MCP, TradingView, Pine Script, Binance, Bybit,
Delta IS, Лига Роботов, Life in Lines.

## TTS caveats (must be read alongside results)

* **This is synthetic speech, not human dictation** — one voice, one rate, no breath,
  disfluencies, noise, or microphone coloration. It compares models relative to each other;
  it is not a prediction of field accuracy.
* **`say -v Milena` verbalizes em dash `—` and guillemets `« »` as "бэкслиш"** (backslash).
  Early versions of `07`/`08` contained them and the ASR faithfully transcribed "бэкслыш".
  They were removed from the scripts; the final audio uses only `, . : ; ? ! ( )` plus
  word-internal hyphens. Em dash and quotes cannot be evaluated with this TTS.
* **Punctuation is not spoken** — it is realized as pauses/prosody. Punctuation scores
  measure how well a model *infers* it.
* **English terms are pronounced by a Russian voice** ("кодекс", "реакт", "питон", "гитхаб").
  This is realistic for a Russian speaker but means correct Latin spelling requires the
  model to know the term, not just hear it.
* **Numbers/URLs excluded** from ground truth: the voice reads them as words ("три целых
  четырнадцать сотых"), so written-form differences would be TTS artifacts.

To regenerate: `bash testdata/generate_audio.sh` (needs the Milena voice).
Raw model outputs and scores: `scratch/model-runs/`; analysis: `docs/MODEL_TESTS.md`.
