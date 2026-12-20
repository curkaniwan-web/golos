# MODEL_TESTS — Russian ASR evaluation for «Голос» (Handy 0.10.3)

Status: **final** (2026-12-19/20). Owner: model-tester (task-3). Scope: model download + verification, synthetic Russian/mixed test
audio, headless runs through Handy's own `transcribe-cpp 0.6.0` engine, accuracy / timing / memory.

> **Host caveat.** Everything below was measured on the actual target host: an **Intel
> x86_64 Mac (i5-8210Y, 2 cores / 4 threads @ 1.6 GHz, 8 GB RAM, macOS 14.8.9)** — not Apple
> Silicon. There is **no Metal / GPU path for transcribe.cpp on this machine**; every run is
> CPU-only (`bound_backend: "CPU"`, device `Intel(R) Core(TM) i5-8210Y CPU @ 1.60GHz`).
> Timings were taken **while the baseline Handy build was compiling and while Spotlight/backup
> indexed the workspace** (load average 20–110 on 4 threads). They are therefore **contended
> and pessimistic**; treat them as a lower bound for this hardware, not a clean benchmark.
> Accuracy numbers are unaffected by load.

> **Update 2026-12-20 — actual «Голос» build (read this first).** The matrix in §4–§7 was
> measured with the **official Handy v0.10.3 release app** (Dec 7 build) while the task-1
> product build was still compiling. The actual «Голос» build (workspace source + dictionary
> layer: vocabulary bias + phonetic aliases + canonical terms) was then run on all 8 clips
> with product defaults (`ru`, 19 custom words). Results: clean Russian `01`–`04` **CER
> 0–0.8 % / WER 0–3.6 %**; `05_mixed_terms` **CER 0.8 / WER 3.9 %, 18/19 terms exact** (only
> API→"App"); `06_pure_terms` **0.0 / 0.0 %, 19/19**; `07_translation_trap` **0.3 / 1.8 %,
> 2/2, fully Russian, no translation**; `08_punctuation` 2.5 / 6.0 %. On a moderately loaded
> machine (load ~7–13) the build runs at **RTF 0.8–1.8x**: 60 s audio → 40–54 s transcribe,
> 51–75 s wall; 5 s audio → ~3–7 s warm (17 s cold after boot). RSS 1.10–1.38 GB. Whisper
> Turbo stays unusable on this CPU (194 s for 4.9 s; 211 s for 21 s, measured under heavy
> load). Yesterday's official-app RTF (0.3–0.9x) was load-inflated. **Use §9 for product
> decisions; §4–§7 remain as the older-release comparison.** Verdict: §8.

## 1. Models

Both files are the catalog's default **Q8_0** builds, downloaded directly from the Hugging Face
repos pinned by `Handy/src-tauri/src/catalog/catalog.json` (revision = repo commit). The
Hugging Face URL shape is `https://huggingface.co/<repository>/resolve/<revision>/<filename>`.

| | Parakeet TDT 0.6B v3 | Whisper Large v3 Turbo |
|---|---|---|
| Role in this test | primary candidate | alternative candidate |
| Catalog id | `parakeet-tdt-0.6b-v3` | `whisper-large-v3-turbo` |
| Repo | `handy-computer/parakeet-tdt-0.6b-v3-gguf` | `handy-computer/whisper-large-v3-turbo-gguf` |
| Revision | `85ac09ea12fc4b1112fa76810059364bc6adc9de` | `18ada752005f5fddef499256f9a458d0b37a203a` |
| File | `parakeet-tdt-0.6b-v3-Q8_0.gguf` | `whisper-large-v3-turbo-Q8_0.gguf` |
| Local path | `models/parakeet-tdt-0.6b-v3-Q8_0.gguf` | `models/whisper-large-v3-turbo-Q8_0.gguf` |
| Size (catalog) | 739 508 576 B | 886 381 728 B |
| Size (on disk) | 739 508 576 B ✅ | 886 381 728 B ✅ |
| SHA-256 (catalog) | `5859f77944efcd8eafa23a6350731960b2b55b2203df51f319665c807d802cc7` | `257aa7ec9121c22c167d5e2c49e3e76b4ba0e6e27ebc13074eba0a80f8190220` |
| SHA-256 (verified, `shasum -a 256`) | matches ✅ | matches ✅ |
| Download URL | https://huggingface.co/handy-computer/parakeet-tdt-0.6b-v3-gguf/resolve/85ac09ea12fc4b1112fa76810059364bc6adc9de/parakeet-tdt-0.6b-v3-Q8_0.gguf | https://huggingface.co/handy-computer/whisper-large-v3-turbo-gguf/resolve/18ada752005f5fddef499256f9a458d0b37a203a/whisper-large-v3-turbo-Q8_0.gguf |
| License | cc-by-4.0 | mit |
| Params / family | 627M / parakeet (TDT) | 809M / whisper |
| Languages | 25 incl. `ru`, `en` (+ uk, pl, de, fr, …) | 100 incl. `ru`, `en` |
| Capabilities (catalog) | streaming **no**, translate no, LID yes, timestamps yes | streaming **no**, translate yes, LID yes, timestamps segment |
| `minEngine` | 0.2.4 | 0.4.1 |

Other quants exist in the catalog (not downloaded): Parakeet F16 1.26 GB / Q6_K 610 MB /
Q5_K_M 549 MB / Q4_K_M 485 MB; Whisper Turbo F16 1.63 GB / Q6_K 693 MB / Q5_K_M 620 MB /
Q4_K_M 536 MB. **Q8_0 was used for both** (best quality/size trade-off in the catalog and the
catalog default); no F16 justification arose. Disk budget: these two files total 1.63 GB, and
both are memory-mapped, not copied, into Handy's data dir during the probe (symlinks).

Other Russian-capable models are listed in the same catalog but were **not** part of this
evaluation: `parakeet-ultra` (740 MB Q8_0, 25 languages, newer), `gigaam-v3-e2e-rnnt`
(274 MB Q8_0, **Russian-only**, catalog blurb "Best for Russian dictation. English may be
unreliable"), `gigaam-v4-e2e-rnnt` (255 MB, ru+en). They are the obvious follow-up candidates
for the Intel-host reality described in §6.

## 2. Test audio (synthetic, TTS)

Generated with macOS `say -v Milena` (ru_RU) directly to 16 kHz mono 16-bit PCM WAV
(`--data-format=LEI16@16000`; verified with `afinfo`). Script and manifest:
`testdata/generate_audio.sh`, `testdata/manifest.json`; ground truth:
`testdata/transcripts/<id>.txt`; audio: `testdata/audio/<id>.wav`.

| id | duration | words | content | TTS rate |
|---|---|---|---|---|
| `01_short_5s` | 4.88 s | 12 | natural Russian technical dictation, short command-like sentence | 180 wpm |
| `02_medium_15s` | 15.93 s | 39 | natural Russian dictation, 3 sentences with commas/colon | 180 wpm |
| `03_long_30s` | 32.25 s | 77 | natural Russian technical dictation about the dictation pipeline (VAD, chunks, punctuation) | 180 wpm |
| `04_long_60s` | 60.88 s | 139 | natural Russian technical dictation: how the team evaluates ASR before release | 180 wpm |
| `05_mixed_terms` | 28.89 s | 77 | Russian with **19 embedded dictionary terms** (Codex, DeepSeek Harness, Claude Code, Remotion, React, TypeScript, JavaScript, Python, SVG, GitHub, API, MCP, TradingView, Pine Script, Binance, Bybit, Delta IS, Лига Роботов, Life in Lines) | 180 wpm |
| `06_pure_terms` | 19.46 s | 26 | the 19 terms alone, one per sentence (no Russian context) | 160 wpm |
| `07_translation_trap` | 20.99 s | 54 | Russian passage where an English translation would be wrong ("Лига Роботов" is a school name, "Delta IS" a company, the phrase "жди ответа" must stay Russian); tests transcribe-not-translate | 180 wpm |
| `08_punctuation` | 24.20 s | 47 | punctuation-rich passage: commas, colon, semicolons, question + exclamation marks, parentheses, hyphenated words | 180 wpm |

Total 212.4 s of audio, 8 clips.

### TTS limitations (read before using the numbers)

* **Synthetic speech, not human dictation.** No breath, no disfluencies/false starts, no room
  noise, no microphone coloration; perfectly clear studio-like voice at a steady rate. Real
  dictation will be harder. These numbers compare models **relative to each other** and are
  a sanity floor for Russian, not a prediction of field accuracy.
* **English terms are pronounced by a Russian voice.** Milena reads Codex/React/Python/GitHub
  as Russian-accented words ("кодекс", "реакт", "питон", "гитхаб"). That is realistic for a
  Russian speaker, but it means **correctly producing the Latin spelling requires the model to
  know the term**, not just hear it — which is exactly the dictionary/custom-words problem.
* **`say` verbalizes em dash `—` and guillemets `« »` as "бэкслиш"** (a TTS quirk discovered
  while testing; both marks are spoken aloud). Those characters were therefore **removed from
  the TTS scripts** — the first versions of `07`/`08` produced "бэкслыш" in every transcript.
  Punctuation in the final audio is limited to marks the voice treats as prosody/silence
  (`, . : ; ? ! ( )` and word-internal hyphen); **em dash and quote marks cannot be evaluated
  with this TTS** and need human recordings.
* Numbers/URLs were likewise kept out of ground truth: the voice speaks "3,14" as "три целых
  четырнадцать сотых", so a written-form mismatch would be a TTS artifact, not an ASR error.
* TTS is deterministic; one voice, one rate per clip, no accents/dialects/noise. A real
  Russian evaluation should add human recordings (at least 1–2 speakers, a noisy room, a headset
  mic, and the 19 terms pronounced naturally in Latin/English).

## 3. How the models were run (Handy's own engine, headless)

Handy 0.10.3 already ships a headless file-transcription path — no probe crate or run of the
probe needed. From `src-tauri/src/cli.rs` + `lib.rs::run_headless_transcription`:

```
handy --transcribe-file <16 kHz mono 16-bit PCM WAV> --model <model id> --json [--repeat N]
```

It drives the same `TranscriptionManager::transcribe` batch path the app uses
(`transcribe-cpp 0.6.0` worker → `Model::load_with` → `Session::run`), including Handy's
chunking, language plan, custom-word handling, filler removal and text normalization. It
rejects non-16k/mono/16-bit input. The model id is the registry id, not a path:
`handy-computer/parakeet-tdt-0.6b-v3-gguf/parakeet-tdt-0.6b-v3-Q8_0.gguf` and
`handy-computer/whisper-large-v3-turbo-gguf/whisper-large-v3-turbo-Q8_0.gguf`.

Because the baseline source build was still compiling, the runs used the **official Handy
v0.10.3 x86_64 release app** (`Handy_x64.app.tar.gz` from GitHub releases, extracted under
`scratch/official-handy/Handy.app`) — same version, same `transcribe-cpp 0.6.0` engine as the
source build. It runs unmodified against a **scratch `HOME`** (`scratch/home`, separate
`scratch/home-whisper`), so the real `~/Library/Application Support/com.pais.handy` is never
touched; the two verified GGUF files are symlinked into
`$HOME/Library/Application Support/com.pais.handy/models/`.

Settings are the app's real `settings_store.json` in that scratch HOME. Defaults are kept
except the two knobs under test: `selected_language` (`"ru"` or `"auto"`; default `auto`) and
`custom_words` (empty or the 19-term dictionary; default empty). `translate_to_english` stays
`false` (default). Other defaults in force: `language_detection: "when_needed"`,
`vad_enabled: true`, `filler_word_removal_enabled: true`, `word_correction_threshold: 0.18`,
`transcribe_accelerator: "auto"` (resolves to CPU on this host). Forced Russian was confirmed in
the app log: `Transcription language: ru (Selected)` (auto shows `auto (Model)`).

Conditions measured:

| condition | `selected_language` | `custom_words` | what it tests |
|---|---|---|---|
| `ru` | `ru` | `[]` | **primary**: forced Russian, no vocabulary hacking |
| `ru-vocab` | `ru` | 19 dictionary terms | forced Russian + the dictionary list as Handy custom words |
| `auto` | `auto` | `[]` | app default: model language detection, no vocabulary |

Note on how custom words act per model (from `managers/transcription.rs` and
`transcribe-cpp-sys 0.6.0`): both Whisper and Parakeet **TDT/RNN-T** heads expose
`TRANSCRIBE_FEATURE_VOCABULARY` (`arch/parakeet/model.cpp` sets it for every non-CTC head;
CTC heads do not take terms yet), so in the `ru-vocab` runs the 19 words go into the run as
`RunOptions.vocabulary` for Parakeet too. When vocabulary was sent, Handy skips its post-hoc
fuzzy corrector (`apply_custom_words`, threshold 0.18); for a model without vocabulary it
would run that corrector instead. The `ru-vocab` numbers therefore measure the model's
**vocabulary bias**, not the fuzzy pass. The matrix below was run on the official release app,
which has vocabulary bias only. The actual «Голос» build adds a deterministic alias/canonical
layer on top of the bias (see `docs/FINAL_REPORT.md` and `audio_toolkit/text.rs`); §9
re-measures that build.

### Reproduce

```bash
cd "<рабочий каталог сборки>"
source .tools/env.sh  # на машине сборки: PATH к cmake/cargo/rustup

# 1. models (sha256 verified in §1)
mkdir -p models && cd models
curl -L -o parakeet-tdt-0.6b-v3-Q8_0.gguf \
  "https://huggingface.co/handy-computer/parakeet-tdt-0.6b-v3-gguf/resolve/85ac09ea12fc4b1112fa76810059364bc6adc9de/parakeet-tdt-0.6b-v3-Q8_0.gguf"
curl -L -o whisper-large-v3-turbo-Q8_0.gguf \
  "https://huggingface.co/handy-computer/whisper-large-v3-turbo-gguf/resolve/18ada752005f5fddef499256f9a458d0b37a203a/whisper-large-v3-turbo-Q8_0.gguf"
shasum -a 256 *.gguf
cd ..

# 2. audio (needs voice "Milena"); writes testdata/audio/*.wav
bash testdata/generate_audio.sh

# 3. headless runs (scratch HOME, portable-style, official v0.10.3 x64 app)
#    one-off:
HOME="$PWD/scratch/home" \
  "scratch/official-handy/Handy.app/Contents/MacOS/handy" \
  --transcribe-file "$PWD/testdata/audio/05_mixed_terms.wav" \
  --model "handy-computer/parakeet-tdt-0.6b-v3-gguf/parakeet-tdt-0.6b-v3-Q8_0.gguf" --json
#    full matrix (writes scratch/model-runs/<model>/<condition>/<clip>.{json,out,err}
#    and appends scratch/model-runs/results.jsonl):
python3 scratch/bench.py --models parakeet --conditions ru --clips all

# 4. score -> scratch/model-runs/scores.json + markdown tables
python3 scratch/score.py
```

`scratch/bench.py` is the harness (takes `--home`, `--models`, `--conditions`, `--clips`,
`--timeout`); `scratch/score.py` computes CER/WER, punctuation F1 and dictionary-term
survival. Raw stdout JSON, stderr logs (`/usr/bin/time -l` output included) and metadata for
every run are in `scratch/model-runs/`. The matrix in §4–§7 was measured with the official
Handy v0.10.3 x86_64 release app (binary dated 2026-12-07), because the baseline source build
(task-1) was still compiling; the release app uses the same CLI code path and the same
transcribe-cpp 0.6.0 engine (CPU build). The **actual «Голос» build** from the workspace
source became available afterwards and is measured separately in §9; it differs in the
dictionary layer and runs at lower load, so its numbers are not mixed into §4–§7. No Handy
source or app code was edited by model-tester.

### Metrics

* **CER**: Levenshtein distance on normalized characters (lowercase, `ё→е`, punctuation
  stripped, whitespace collapsed and spaces removed) divided by reference length.
* **WER**: Levenshtein distance on the same normalized word sequence divided by reference
  word count. Hyphenated compounds become two words (`русско-английские` → `русско английские`)
  while TTS may speak them as one, so WER slightly over-penalizes hyphenated words.
* **Punctuation F1**: multiset F1 over `, . : ; ! ? — « » ( )` between raw reference and raw
  hypothesis. The reference is the written script; the TTS speaks punctuation as pauses
  (if at all), so this measures how well a model *infers* punctuation, not whether it heard it.
* **Dictionary term survival**: for clips whose reference contains dictionary terms, count the
  19 terms whose canonical spelling appears as a contiguous word sequence in the hypothesis,
  case-insensitively, with `Лига Роботов` accepted in its inflected form where the script uses
  it; "exact case" additionally requires the canonical casing (`Codex`, `GitHub`, `Pine
  Script`, …). `06_pure_terms` lists all 19; `05` uses 19 in sentence context; `07` contains
  `Лига Роботов` and `Delta IS` and nothing else from the list (2 terms).
* **Timing**: `transcribe_ms`/`best_ms` is Handy's own `Instant` around
  `TranscriptionManager::transcribe` (model already loaded; excludes process start, model
  load and JSON print); `load_ms` is the cold model load; `wall_s` is the whole process wall
  time from `/usr/bin/time -l`; `RTF = audio_seconds / transcribe_seconds` (higher is faster;
  `<1` means slower than real time); peak RSS is `/usr/bin/time -l` "maximum resident set
  size" of the whole process (model file is mmap'd, so it is counted once touched).

## 4. Results — accuracy

Cells are **CER % / WER %**; `—` = not run. Parakeet `auto` transcripts are byte-identical
to `ru` on all four clips it was run on, so those cells mirror `ru`. Rows labelled *actual
Golos build* are from §9 (its `ru` row is the `custom_words=[]` A/B control); rows labelled
*official release app* are the §4–§7 matrix.

| model | condition | 01 | 02 | 03 | 04 | 05 | 06 | 07 | 08 |
|---|---|---|---|---|---|---|---|---|---|
| Parakeet V3 Q8_0 — actual Golos build | ru | — | — | — | — | 13.7 / 22.1 | — | — | — |
| Parakeet V3 Q8_0 — actual Golos build | ru-vocab | 0.0 / 0.0 | 0.4 / 2.6 | 0.0 / 0.0 | 0.8 / 3.6 | 0.8 / 3.9 | 0.0 / 0.0 | 0.3 / 1.8 | 2.5 / 6.0 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru | 0.0 / 0.0 | 0.4 / 2.6 | 0.0 / 0.0 | 0.8 / 3.6 | 13.7 / 22.1 | 22.6 / 53.8 | 2.7 / 5.5 | 2.5 / 6.0 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru-vocab | — | — | — | — | 12.4 / 16.9 | 19.9 / 34.6 | 2.7 / 5.5 | 2.5 / 6.0 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | auto | 0.0 / 0.0 | — | — | — | 13.7 / 22.1 | 22.6 / 53.8 | 2.7 / 5.5 | 2.5 / 6.0 |
| Whisper Large v3 Turbo Q8_0 (official release app) | ru | — | — | — | — | — | — | 2.4 / 3.6 | — |
| Whisper Large v3 Turbo Q8_0 (official release app) | auto | 0.0 / 0.0 | — | — | — | — | — | — | — |

**Whisper coverage is partial.** Only two Whisper Turbo clips were run: `01` under `auto`
and `07` under forced `ru`. Each short clip costs 3–4 minutes on this CPU (§6), so the
remaining Whisper matrix (mixed terms, pure terms, punctuation, long-form) was stopped when
the lead called time; **Whisper's dictionary-term and mixed-term accuracy is untested**.
A `—` is not a failure.

Observations (official release app unless stated):

* **Clean Russian dictation (`01`–`04`)** — Parakeet is essentially exact: CER 0–0.8 %,
  WER 0–2.6 % on three clips and WER 3.6 % on the 60 s clip. The residual errors are
  punctuation and a few word-level slips, not misheard speech: `02` loses the comma in
  "запятые, точки" and turns the colon after "ввод" into a comma; `04` has
  "русскоанглийские" (hyphen loss; partly a WER artifact) and two slips
  ("терминам. Которые" / "названием сервисов" for "названиям сервисов",
  "обсуждаемы" for "обсуждаем"). The actual «Голос» build produces the same texts/scores
  on `01`–`04` (§9).
* **Translation trap (`07`)** — Parakeet forced `ru` on the release app: 2.7 / 5.5, `auto`
  identical. Fully Russian output, **no translation**; names are transliterated ("Лига
  роботов", "Делта Ис") rather than kept in Latin. Whisper forced `ru`: 2.4 / 3.6, also
  fully Russian, same transliteration ("Лига роботов", "Делта ИС"). Neither model translated
  with `translate_to_english = false`; Parakeet `auto` stayed Russian too. The actual
  «Голос» build with its dictionary gets **0.3 / 1.8 and 2/2 names exact** (§9).
  (`translate_to_english = true` would translate by design and was not tested.)
* **English technical terms in Russian context (`05`, `06`)** — the weak spot of the release
  app. With forced `ru` and no custom words, Parakeet scores CER 13.7 % / WER 22.1 % on `05`
  and CER 22.6 % / WER 53.8 % on `06`. Terms are heard as Russian look-alikes: Codex→"кодекс",
  Claude Code→"клод-код", Python→"PIS"/"PISIN", GitHub→"GTB"/"G-Sub", API→"App"/"Appie",
  SVG→"VSVG", JavaScript→"джева-скрипт", DeepSeek Harness→"DeepSig Hornes"/"Dipsic
  Hornius", TradingView→"Традин V"/"TradinVo", Life in Lines→"Life Inlines". Pure terms
  (`06`) are hardest because no Russian context anchors the language. **The actual build's
  dictionary layer fixes most of these** (§5 update, §9): `05` 0.8 / 3.9 with 18/19 exact;
  `06` 0.0 / 0.0, 19/19. Only API→"App" remains in `05`.
* **Punctuation** — inferred from pauses, not heard (TTS does not speak punctuation):

| model | condition | clip | ref marks | hyp marks | F1 |
|---|---|---|---|---|---|
| Parakeet V3 Q8_0 — actual Golos build | ru | 05_mixed_terms | 12 | 12 | 1.000 |
| Parakeet V3 Q8_0 — actual Golos build | ru-vocab | 01_short_5s | 2 | 2 | 1.000 |
| Parakeet V3 Q8_0 — actual Golos build | ru-vocab | 02_medium_15s | 7 | 7 | 0.857 |
| Parakeet V3 Q8_0 — actual Golos build | ru-vocab | 03_long_30s | 11 | 11 | 0.909 |
| Parakeet V3 Q8_0 — actual Golos build | ru-vocab | 04_long_60s | 23 | 22 | 0.889 |
| Parakeet V3 Q8_0 — actual Golos build | ru-vocab | 05_mixed_terms | 12 | 12 | 1.000 |
| Parakeet V3 Q8_0 — actual Golos build | ru-vocab | 06_pure_terms | 19 | 19 | 0.053 |
| Parakeet V3 Q8_0 — actual Golos build | ru-vocab | 07_translation_trap | 11 | 11 | 0.909 |
| Parakeet V3 Q8_0 — actual Golos build | ru-vocab | 08_punctuation | 23 | 21 | 0.727 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | auto | 01_short_5s | 2 | 2 | 1.000 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | auto | 05_mixed_terms | 12 | 12 | 1.000 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | auto | 06_pure_terms | 19 | 19 | 0.053 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | auto | 07_translation_trap | 11 | 11 | 0.909 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | auto | 08_punctuation | 23 | 21 | 0.727 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru | 01_short_5s | 2 | 2 | 1.000 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru | 02_medium_15s | 7 | 7 | 0.857 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru | 03_long_30s | 11 | 11 | 0.909 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru | 04_long_60s | 23 | 22 | 0.889 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru | 05_mixed_terms | 12 | 12 | 1.000 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru | 06_pure_terms | 19 | 19 | 0.053 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru | 07_translation_trap | 11 | 11 | 0.909 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru | 08_punctuation | 23 | 21 | 0.727 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru-vocab | 05_mixed_terms | 12 | 12 | 1.000 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru-vocab | 06_pure_terms | 19 | 19 | 0.053 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru-vocab | 07_translation_trap | 11 | 11 | 0.909 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru-vocab | 08_punctuation | 23 | 21 | 0.727 |
| Whisper Large v3 Turbo Q8_0 (official release app) | auto | 01_short_5s | 2 | 2 | 1.000 |
| Whisper Large v3 Turbo Q8_0 (official release app) | ru | 07_translation_trap | 11 | 11 | 0.909 |

  `01`–`05`, `07`: F1 0.86–1.0. `08` (24.2 s, densest punctuation): F1 0.727 — 23 marks
  in the reference, 21 produced; misses the colon after "итоги" (→ period), merges
  "Да! Проверьте:" into "Да, проверьте.", drops the period before "Всё" and merges
  "точно, приложение". `06`'s 0.053 is a convention mismatch (model separates pure terms
  with commas; reference uses periods), not a dictation failure. `02` loses one comma
  (0.857), `04` misses 1 of 23 marks (0.889). The actual build is unchanged on `08`
  (2.5 / 6.0, F1 0.727) — punctuation remains the main accuracy gap.

## 5. Dictionary terms

Term survival for clips whose reference contains dictionary terms (metric in §3;
"ci" ignores case, "exact" requires canonical spelling/casing such as `Codex`,
`GitHub`, `Pine Script`):

| model | condition | clip | terms survived (ci) | exact case | missing |
|---|---|---|---|---|---|
| Parakeet V3 Q8_0 — actual Golos build | ru | 05_mixed_terms | 9/19 | 7/19 | Codex, DeepSeek Harness, Claude Code, JavaScript, Python, SVG, GitHub, API, TradingView, Life in Lines |
| Parakeet V3 Q8_0 — actual Golos build | ru-vocab | 05_mixed_terms | 18/19 | 18/19 | API |
| Parakeet V3 Q8_0 — actual Golos build | ru-vocab | 06_pure_terms | 19/19 | 19/19 | — |
| Parakeet V3 Q8_0 — actual Golos build | ru-vocab | 07_translation_trap | 2/2 | 2/2 | — |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | auto | 05_mixed_terms | 9/19 | 7/19 | Codex, DeepSeek Harness, Claude Code, JavaScript, Python, SVG, GitHub, API, TradingView, Life in Lines |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | auto | 06_pure_terms | 9/19 | 9/19 | Codex, DeepSeek Harness, Claude Code, Python, GitHub, API, TradingView, Pine Script, Delta IS, Лига Роботов |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | auto | 07_translation_trap | 1/2 | 0/2 | Delta IS |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru | 05_mixed_terms | 9/19 | 7/19 | Codex, DeepSeek Harness, Claude Code, JavaScript, Python, SVG, GitHub, API, TradingView, Life in Lines |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru | 06_pure_terms | 9/19 | 9/19 | Codex, DeepSeek Harness, Claude Code, Python, GitHub, API, TradingView, Pine Script, Delta IS, Лига Роботов |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru | 07_translation_trap | 1/2 | 0/2 | Delta IS |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru-vocab | 05_mixed_terms | 11/19 | 10/19 | Codex, Claude Code, JavaScript, Python, SVG, GitHub, API, TradingView |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru-vocab | 06_pure_terms | 12/19 | 12/19 | Codex, DeepSeek Harness, Claude Code, Python, GitHub, API, Лига Роботов |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru-vocab | 07_translation_trap | 1/2 | 0/2 | Delta IS |
| Whisper Large v3 Turbo Q8_0 (official release app) | ru | 07_translation_trap | 1/2 | 0/2 | Delta IS |

**What `custom_words` does — official release app.** In the `ru-vocab` runs the 19 terms were
sent to Parakeet as vocabulary bias (`RunOptions.vocabulary`); the fuzzy `apply_custom_words`
pass is skipped when vocabulary was sent, so the release-app table measures the bias alone. It
repaired some **Latin-script** near-misses and nothing rendered in Cyrillic (the product build's
alias/canonical layers change this — see the Update below and §9):

| clip | `ru`, no vocab | `ru` + 19-term dictionary (release app) | recovered by the dictionary |
|---|---|---|---|
| `05_mixed_terms` | 9/19 ci, 7/19 exact; CER 13.7 / WER 22.1 | **11/19 ci, 10/19 exact; CER 12.4 / WER 16.9** | DeepSeek Harness (from "DeepSig Hornes"), Life in Lines (from "Life Inlines"); exact case also restored for Лига Роботов (Delta IS and Pine Script already survived) |
| `06_pure_terms` | 9/19 ci, 9/19 exact; CER 22.6 / WER 53.8 | **12/19 ci, 12/19 exact; CER 19.9 / WER 34.6** | TradingView (from "TradinVo"), Pine Script (from "PineScript"), Delta IS (from "DeltaIs") |
| `07_translation_trap` | 1/2 ci, 0/2 exact; CER 2.7 / WER 5.5 | 1/2 ci, 0/2 exact; unchanged | none — "Делта Ис" is not corrected to "Delta IS"; "Лига роботов" stays lowercase here, while in `05` the bias produced "Лига Роботов" |
| `08_punctuation` | no dictionary terms in reference | identical text | none expected; dictionary does not disturb the text |

Still lost **with** the dictionary on the release app — `05`: Codex ("кодекс"), Claude Code
("клод-код"), JavaScript ("джева-скрипт"), Python ("PIS"), SVG ("VSVG"), GitHub ("GTB"), API
("Appie"), TradingView ("Традин V"); `06`: Codex, DeepSeek Harness ("Dipsic Hornius"), Claude
Code ("Cloud Code"), Python ("PISIN"), GitHub ("G-Sub"), API ("Appie"), Лига Роботов ("Liga
роботов"). Every one of those was rendered in Cyrillic or is too far in Latin letters for an
edit-distance match. **The failure mode is transliteration, not spelling**: vocabulary bias
helps Latin near-misses but did not fix the Cyrillic renderings above. Whisper receives the
terms as a vocabulary prompt, but it was not measured on these clips (§4). On `07`, Whisper
`ru` without vocab also gave 1/2 ci / 0/2 exact ("Лига роботов", "Делта ИС").

**Update — actual «Голос» build (§9).** The numbers above are from the official release app,
where the vocabulary bias alone left Cyrillic renderings uncorrected. The product build adds
two deterministic layers on top of the bias — phonetic aliases (`клод-код`→Claude Code,
`гитхаб`→GitHub, `джава-скрипт`→JavaScript, …) and canonical-term correction (case/spacing) —
and with the same `ru` + 19 terms it reaches **18/19 exact on `05`** (CER 0.8 / WER 3.9; only
API→"App"), **19/19 on `06`** (0.0 / 0.0), **2/2 on `07`** (0.3 / 1.8). A/B on `05` with
`custom_words = []` gives 9/19 and 13.7 / 22.1, so the dictionary layer is what closes the
gap. `docs/FINAL_REPORT.md` §2.5 documents the three layers; the alias layer respects
context ("Гражданский кодекс" is not rewritten).

## 6. Results — timing and memory

`transcribe s` = Handy's measured `TranscriptionManager::transcribe` wall time (model
already loaded); `RTF = audio / transcribe` (higher is faster; `<1` = slower than real
time); `load s` = cold model load; `wall s` = whole process from `/usr/bin/time -l`;
`peak RSS MB` = `/usr/bin/time -l` "maximum resident set size" (mmap'd model counted once
touched).

| model | condition | clip | audio s | transcribe s | RTF | load s | wall s | peak RSS MB |
|---|---|---|---|---|---|---|---|---|
| Parakeet V3 Q8_0 — actual Golos build | ru | 05_mixed_terms | 28.89 | 48.17 | 0.600x | 1.25 | 61.8 | 1288 |
| Parakeet V3 Q8_0 — actual Golos build | ru-vocab | 01_short_5s | 4.88 | 16.98 | 0.290x | 3.92 | 23.8 | 1163 |
| Parakeet V3 Q8_0 — actual Golos build | ru-vocab | 02_medium_15s | 15.93 | 11.67 | 1.370x | 0.72 | 12.9 | 1218 |
| Parakeet V3 Q8_0 — actual Golos build | ru-vocab | 03_long_30s | 32.25 | 18.66 | 1.730x | 0.62 | 19.7 | 1383 |
| Parakeet V3 Q8_0 — actual Golos build | ru-vocab | 04_long_60s | 60.88 | 39.97 | 1.520x | 0.83 | 51.2 | 1383 |
| Parakeet V3 Q8_0 — actual Golos build | ru-vocab | 05_mixed_terms | 28.89 | 22.90 | 1.260x | 0.98 | 24.4 | 1334 |
| Parakeet V3 Q8_0 — actual Golos build | ru-vocab | 06_pure_terms | 19.46 | 13.11 | 1.480x | 0.58 | 14.3 | 1235 |
| Parakeet V3 Q8_0 — actual Golos build | ru-vocab | 07_translation_trap | 20.99 | 25.92 | 0.810x | 0.73 | 27.1 | 1098 |
| Parakeet V3 Q8_0 — actual Golos build | ru-vocab | 08_punctuation | 24.20 | 27.59 | 0.880x | 0.82 | 28.9 | 1145 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | auto | 01_short_5s | 4.88 | 16.11 | 0.303x | 3.44 | 20.1 | 1162 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | auto | 05_mixed_terms | 28.89 | 42.12 | 0.686x | 2.96 | 65.9 | 1271 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | auto | 06_pure_terms | 19.46 | 34.96 | 0.557x | 1.10 | 46.3 | 1233 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | auto | 07_translation_trap | 20.99 | 31.88 | 0.658x | 1.80 | 40.5 | 1235 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | auto | 08_punctuation | 24.20 | 50.05 | 0.483x | 1.92 | n/a* | 1262 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru | 01_short_5s | 4.88 | 15.28 | 0.319x | 2.85 | 18.8 | 1162 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru | 02_medium_15s | 15.93 | 19.65 | 0.811x | 1.03 | 21.3 | 1217 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru | 03_long_30s | 32.25 | 39.54 | 0.816x | 0.90 | 46.8 | 1357 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru | 04_long_60s | 60.88 | 65.97 | 0.923x | 0.98 | 77.6 | 1369 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru | 05_mixed_terms | 28.89 | 35.62 | 0.811x | 0.86 | 37.1 | 1333 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru | 06_pure_terms | 19.46 | 20.70 | 0.940x | 0.80 | 22.1 | 1233 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru | 07_translation_trap | 20.99 | 47.17 | 0.445x | 2.10 | 57.1 | 1242 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru | 08_punctuation | 24.20 | 47.18 | 0.513x | 1.84 | 55.6 | 1275 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru-vocab | 05_mixed_terms | 28.89 | 64.20 | 0.450x | 1.92 | 83.7 | 1334 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru-vocab | 06_pure_terms | 19.46 | 23.78 | 0.818x | 1.53 | 26.0 | 1235 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru-vocab | 07_translation_trap | 20.99 | 40.48 | 0.519x | 0.94 | 54.6 | 1182 |
| Parakeet TDT 0.6B v3 Q8_0 (official release app) | ru-vocab | 08_punctuation | 24.20 | 39.03 | 0.620x | 1.62 | 61.7 | 1277 |
| Whisper Large v3 Turbo Q8_0 (official release app) | auto | 01_short_5s | 4.88 | 194.11 | 0.025x | 0.77 | 200.8 | 1020 |
| Whisper Large v3 Turbo Q8_0 (official release app) | ru | 07_translation_trap | 20.99 | 211.05 | 0.099x | 0.38 | 235.0 | 995 |

`*` `auto / 08_punctuation`'s process wall time is unusable: the machine slept for ~17 h
while that process was running and it resumed on wake. Handy's own `transcribe_ms` = 50.0 s
is the valid figure. `auto / 07` was run twice by overlapping runners; both transcripts are
identical and the first run is kept. The two `01` rows under `auto` are the initial smoke
runs (Parakeet and Whisper), taken before the matrix with the same app defaults.

**Parakeet TDT 0.6B v3 Q8_0 (CPU)**

* Whole `ru` pass: 212.4 s of audio transcribed in **291.1 s** of `transcribe` time
  (aggregate RTF 0.73x) across 8 processes, plus ~2–3 s process start and 0.8–2.9 s model
  load per clip.
* Cleanest runs (load average ~20–30: `02`, `03`, `04`, `06`): **RTF 0.81–0.94x** —
  16 s clip → ~20 s, 32 s → ~40 s, 61 s → ~66 s.
* Short audio pays a large fixed cost: 4.9 s → 15.3 s (RTF 0.32x). Roughly **10–15 s fixed
  per clip/chunk + ~0.9× the audio duration**. On this host a 5-second dictation is a
  15–20 s wait.
* Runs under load 40–110 (`07`, `08`, the `ru-vocab` pass, the `auto` pass) are 1.5–2×
  slower for the same work: e.g. `06` (`ru`, 19.5 s) took 20.7 s while `07` (`ru`, 21.0 s)
  took 47.2 s. Treat those RTFs as pessimistic; on a quiet machine expect roughly the
  0.8–0.9x figure.
* Peak RSS **1.16–1.37 GB**; cold load 0.8–3.4 s.

**Whisper Large v3 Turbo Q8_0 (CPU)**

* `01` (4.88 s, `auto`): **194.1 s** transcribe, 200.8 s wall, RTF **0.025x**, load 0.77 s,
  RSS 1.02 GB.
* `07` (20.99 s, forced `ru`): **211.1 s** transcribe, 235.0 s wall, RTF **0.099x**,
  load 0.38 s, RSS 1.00 GB.
* Both are one 30 s Whisper window, so the cost is almost entirely fixed: **~3.2–3.5 min
  per 30 s window + ~1× audio**. Extrapolating (not measured): a 30 s dictation ≈ 5–8 min,
  a 60 s dictation (2–3 chunks) ≈ 10–12 min on this host. That is ~12× slower than
  Parakeet on the 5 s clip and ~5× slower on the 21 s clip under the same load (RTF
  0.025–0.099x vs 0.44–0.94x; the adapted build reaches 0.8–1.8x, §6.1). Whisper was not
  re-measured at lower load; even halving these figures leaves ~1–2 min per phrase. For
  live dictation on this Intel Mac it is unusable; it could serve as an offline
  file-transcription model on a stronger machine (Apple Silicon/Metal, the normal target
  for this engine, was not tested here).
* Peak RSS **~1.0 GB**, cold load <1 s — memory is not the problem, CPU is.

Under the heavy load of this matrix, neither model approached real-time dictation on this
2-core 1.6 GHz Intel CPU with no GPU. On the actual build at lower load Parakeet does
(§6.1); Whisper was not re-measured. Both fit in 8 GB alongside the OS; Parakeet (~1.1–1.4 GB)
is the safer choice when other apps are open.

### 6.1 Re-measurement — actual «Голос» build, lower load (2026-12-20)

The table and bullets above were taken on the official release app at load 20–110 (build +
Spotlight). Once the build finished, the actual product build was run at load **~6.6–13**:

| clip | transcribe s | RTF | wall s | peak RSS MB |
|---|---|---|---|---|
| `01_short_5s` (cold after boot) | 16.98 | 0.29x | 23.8 | 1163 |
| `01_short_5s` (warm re-run) | 2.77 | 1.76x | — | — |
| `02_medium_15s` | 11.67 | 1.37x | 12.9 | 1218 |
| `03_long_30s` | 18.66 | 1.73x | 19.7 | 1383 |
| `04_long_60s` | 39.97 | 1.52x | 51.2 | 1383 |
| `05_mixed_terms` (dictionary on) | 22.90 | 1.26x | 24.4 | 1334 |
| `06_pure_terms` | 13.11 | 1.48x | 14.3 | 1235 |
| `07_translation_trap` | 25.92 | 0.81x | 27.1 | 1098 |
| `08_punctuation` | 27.59 | 0.88x | 28.9 | 1145 |

Official release re-runs same morning at load ~13: `01` 5.91 s (0.83x), `05` 19.71 s (1.47x)
vs 15.28 s / 64.20 s yesterday. Lead's independent run of the product binary: `04` 54.3 s
transcribe (RTF 1.12x), 75 s wall, RSS 1.03–1.32 GB.

Revised reading: **yesterday's RTF figures are load-inflated ~2–3x**. On the actual build a
warm, moderately loaded machine is **at or faster than real time** for long clips (RTF
~0.8–1.8x; 60 s → 40–54 s transcribe, 51–75 s wall; 30 s → 19–25 s), and short clips pay
~3–6 s fixed cost (5 s → ~3–7 s warm). The first run after boot is 3–6x slower while the
705 MB of weights are paged in (16.98 s vs 2.77 s). Whisper was not re-measured; even if a
quiet machine halved its 194 s / 211 s, it would stay unusable for live dictation here.

## 7. Full transcripts (raw model outputs)

Ground truth: `testdata/transcripts/<clip>.txt`. Parakeet `auto` is byte-identical to
`ru` on `05`/`06`/`07`/`08`, so those are not repeated; Whisper `auto` on `01` equals the
reference exactly. Every run's raw stdout/stderr is in
`scratch/model-runs/<model>/<condition>/<clip>.out`, `.err` and `.json`.

### Parakeet V3 Q8_0 — forced `ru`, no custom words

**`01_short_5s`**

> Открой настройки и проверь, какая модель распознавания речи выбрана сейчас по умолчанию.

**`02_medium_15s`**

> Сегодня я надиктовываю письмо коллегам без клавиатуры. Сначала расскажу, зачем нам локальный голосовой ввод, он работает без интернета и не отправляет записи на сторонние серверы. Потом проверю, как приложение расставляет запятые точки, и сохраню готовый текст в историю.

**`03_long_30s`**

> Локальный голосовой ввод состоит из нескольких частей. Микрофон записывает звук, затем детектор речи отбрасывает тишину и разбивает запись на фрагменты. Каждый фрагмент уходит в модель распознавания, которая возвращает текст с пунктуацией. После этого необязательная модель исправляет ошибки и приводит технические термины к единому виду. Важно, чтобы задержка оставалась небольшой. Пользователь хочет видеть результат через секунду после того, как закончил говорить. Поэтому мы тестируем разные модели на одном и том же наборе записей и сравниваем скорость и точность.

**`04_long_60s`**

> Сегодня я хочу подробно рассказать, как мы проверяем качество распознавания речи перед выпуском приложения. Сначала мы записываем набор тестовых фраз, короткие команды, длинные рассуждения, смешанные русскоанглий предложения и тексты с большим количеством знаков препинания. Потом каждую запись пропускаем через две модели и сохраняем результат в отдельный файл. Для каждой модели считаем время работы, потребление памяти и количество ошибок. Особое внимание уделяем терминам. Которые встречаются в нашей работе названием сервисов, библиотек и инструментов. Если модель теряет или искажает такие слова, пользователю приходится исправлять текст вручную, а это раздражает, поэтому мы сравниваем несколько вариантов и выбираем тот, который лучше всего подходит для ежедневной диктовки. Отдельно проверяем поведение на длинных записях. Важно, чтобы модель не обрывала текст и не начинала повторяться. После сравнения мы фиксируем результаты в документе и обсуждаемы с командой. Только после этого принимаем решение о модели по умолчанию.

**`05_mixed_terms`**

> Сегодня мы обсудим, как кодекс и DeepSig Hornes помогают писать код. Я открыл клод-код и попросил собрать компонент на React и TypeScript. Потом мы добавили анимации в remotion, проверили джева-скрипт и PIS, а также экспортировали иконки VSVG. Изменения я запушил в GTB, описал App и подключил MCP. Для аналитики рынка используем Традин V и Pine Script, а сделки тестируем на Binance и Bybit. Отдельно в списке есть Delta IS, Лига роботов и проект Life Inlines.

**`06_pure_terms`**

> Кодекс, Dipsic Hornius, Cloud Code, Remotion, React, TypeScript, JavaScript, PISIN, SVG, G-Sub, Appie, MCP, TradinVo, PineScript, Binance, Bybit, DeltaIs, Liga роботов, Life in Lines.

**`07_translation_trap`**

> Мы не переводим этот текст на английский. Дословный перевод здесь только запутает. Лига роботов является названием школы, а не фразой про роботов. Делта Ис является именем компания, а не английским предложением. Пользователь диктует по-русски, и в тексте должны остаться русские слова, а не их перевод. Проверь, что фраза жди ответа осталась на русском языке.

**`08_punctuation`**

> Итак, подведем итоги. Во-первых, модель должна работать локально, во-вторых, быстро, даже без интернета. В-третьих, точно, приложение голос предназначено для диктовки. Вы готовы? Да, проверьте. Запятая, двоеточие, тире и кавычки. Все это важно. Не забудьте про вопросительные и восклицательные знаки, а также про скобки, например, вот такие.

### Parakeet V3 Q8_0 — forced `ru`, custom_words = 19-term dictionary

**`05_mixed_terms`**

> Сегодня мы обсудим, как кодекс и DeepSeek Harness помогают писать код. Я открыл клод-код и попросил собрать компонент на React и TypeScript. Потом мы добавили анимации в remotion, проверили джева-скрипт и PIS, а также экспортировали иконки VSVG. Изменения я запушил в GTB, описал App и подключил MCP. Для аналитики рынка используем Традин V и Pine Script, а сделки тестируем на Binance и Bybit. Отдельно в списке есть Delta IS, Лига Роботов и проект Life in Lines.

**`06_pure_terms`**

> Кодекс, Dipsic Hornius, Cloud Code, Remotion, React, TypeScript, JavaScript, PISIN, SVG, G-Sub, Appie, MCP, TradingView, Pine Script, Binance, Bybit, Delta IS, Liga роботов, Life in Lines.

**`07_translation_trap`**

> Мы не переводим этот текст на английский. Дословный перевод здесь только запутает. Лига роботов является названием школы, а не фразой про роботов. Делта Ис является именем компания, а не английским предложением. Пользователь диктует по-русски, и в тексте должны остаться русские слова, а не их перевод. Проверь, что фраза жди ответа осталась на русском языке.

**`08_punctuation`**

> Итак, подведем итоги. Во-первых, модель должна работать локально, во-вторых, быстро, даже без интернета. В-третьих, точно, приложение голос предназначено для диктовки. Вы готовы? Да, проверьте. Запятая, двоеточие, тире и кавычки. Все это важно. Не забудьте про вопросительные и восклицательные знаки, а также про скобки, например, вот такие.

### Parakeet V3 Q8_0 — `auto` language, no custom words (only clips not byte-identical to `ru`)

### Whisper Turbo Q8_0 — `auto` language (smoke run)

**`01_short_5s`**

> Открой настройки и проверь, какая модель распознавания речи выбрана сейчас по умолчанию.

### Whisper Turbo Q8_0 — forced `ru`

**`07_translation_trap`**

> Мы не переводим этот текст на английский. Дословный перевод здесь только запутает. Лига роботов является названием школы, а не фразой про роботов. Делта ИС является именем компании, а не английским предложением. Пользователь диктует по-русски, и в тексте должны остаться русские слова, а не их перевод. Проверь, что фраза жди ответа осталась на русском языке.

### Actual «Голос» build — `ru` + 19-term dictionary (2026-12-20, §9)

**`05_mixed_terms`**

> Сегодня мы обсудим, как Codex и DeepSeek Harness помогают писать код. Я открыл Claude Code и попросил собрать компонент на React и TypeScript. Потом мы добавили анимации в Remotion, проверили JavaScript и Python, а также экспортировали иконки SVG. Изменения я запушил в GitHub, описал App и подключил MCP. Для аналитики рынка используем TradingView и Pine Script, а сделки тестируем на Binance и Bybit. Отдельно в списке есть Delta IS, Лига Роботов и проект Life in Lines.

**`06_pure_terms`**

> Codex, DeepSeek Harness, Claude Code, Remotion, React, TypeScript, JavaScript, Python, SVG, GitHub, API, MCP, TradingView, Pine Script, Binance, Bybit, Delta IS, Лига Роботов, Life in Lines.

**`07_translation_trap`**

> Мы не переводим этот текст на английский. Дословный перевод здесь только запутает. Лига Роботов является названием школы, а не фразой про роботов. Delta IS является именем компания, а не английским предложением. Пользователь диктует по-русски, и в тексте должны остаться русские слова, а не их перевод. Проверь, что фраза жди ответа осталась на русском языке.

**`05_mixed_terms` — same build, `custom_words = []` (A/B control)**

> Сегодня мы обсудим, как кодекс и DeepSig Hornes помогают писать код. Я открыл клод-код и попросил собрать компонент на React и TypeScript. Потом мы добавили анимации в remotion, проверили джева-скрипт и PIS, а также экспортировали иконки VSVG. Изменения я запушил в GTB, описал App и подключил MCP. Для аналитики рынка используем Традин V и Pine Script, а сделки тестируем на Binance и Bybit. Отдельно в списке есть Delta IS, Лига роботов и проект Life Inlines.

Raw files: `scratch/model-runs/adapted/*.json`, `*.err`, `summary.json`; also appended to
`scratch/model-runs/results.jsonl` (model `adapted`) and scored in `scores.json`.

## 8. Findings, limitations, recommendation

### Verdict

| question | answer |
|---|---|
| **Primary model** | **Parakeet TDT 0.6B v3 Q8_0** (`models/parakeet-tdt-0.6b-v3-Q8_0.gguf`, 739.5 MB). The only candidate usable interactively on this host. **Actual «Голос» build** (§9, `ru` + 19-term dictionary): clean Russian `01`–`04` CER 0–0.8 % / WER 0–3.6 %; `05` mixed terms CER 0.8 / WER 3.9 with **18/19 terms exact**; `06` pure terms **0.0 / 0.0, 19/19**; `07` trap **0.3 / 1.8, 2/2**, fully Russian; `08` 2.5 / 6.0. At load ~7–13: **RTF 0.8–1.8x** (60 s → 40–54 s transcribe, 51–75 s wall; 5 s → ~3–7 s warm, 17 s cold); RSS 1.10–1.38 GB. Punctuation is the remaining weakness (`08` F1 0.727). |
| **Alternative** | **Whisper Large v3 Turbo Q8_0** (`models/whisper-large-v3-turbo-Q8_0.gguf`, 886.4 MB). Accuracy on the two clips measured on the release app is as good or slightly better (`01` exact; `07` CER 2.4 / WER 3.6 vs Parakeet 2.7 / 5.5) and it did not translate with forced `ru`; the adapted Parakeet build beats both on `07` (0.3 / 1.8). But on this CPU it costs **~3.2–3.5 min per 30 s window** (RTF 0.025–0.099x; 194 s for a 4.9 s clip, 211 s for a 21 s clip, measured under heavy load): unusable for live dictation on Intel. Even halving those numbers on a quiet machine leaves ~1–2 min per phrase. Keep it as an optional "accurate / slow" model or for offline files, with a warning; do not make it the default on this hardware. Its term handling is untested. |
| **Forced `ru` vs `auto`** | No accuracy difference on this corpus: Parakeet `auto` produced byte-identical transcripts to `ru` on `05`–`08` (and `01`), including the pure-English-terms clip and the translation trap; no English output, no translation. Still, default the app to `ru` (deterministic, skips LID, avoids surprises on English-heavy or very short audio). Whisper was only tested `auto` on `01` (exact) and forced `ru` on `07` (exact Russian); its `auto` behaviour on mixed input is untested. |
| **`custom_words` (dictionary)** | Three layers in the actual build: model vocabulary bias + deterministic phonetic aliases + canonical-term correction. The 19 terms are passed as bias on Parakeet (`vocabulary_terms=19`), and the aliases/canonical layer repairs Cyrillic renderings. **Official release app** (bias only): mixed 9→11/19 terms (WER 22.1→16.9 %), pure 9→12/19 (53.8→34.6 %), `07` unchanged 1/2 — most Cyrillic renderings stayed wrong. **Actual «Голос» build** (§9): `05` **18/19** (CER 0.8 / WER 3.9; only API→"App"), `06` **19/19** (0.0 / 0.0), `07` **2/2** (0.3 / 1.8). A/B on `05` with `custom_words=[]`: 9/19, 13.7 / 22.1 — the dictionary layer is what closes the gap. No harm on `08`. |
| **Translation-to-English check** | Passed for both models where measured: `07` stayed fully Russian with `translate_to_english = false` (Parakeet `ru` and `auto` on the release app; adapted build `ru`+dictionary: 0.3 / 1.8, no translation, names exact; Whisper `ru`); Whisper `auto` on `01` stayed Russian. No model translated. |

### Recommended product configuration for «Голос» on this Intel Mac

1. Default model: **Parakeet TDT 0.6B v3 Q8_0**. It is the only one that finishes a
   phrase in a plausible time, and its clean-Russian accuracy is excellent in this test.
2. Ship `selected_language = "ru"` as the default for the Russian UI (auto gives the same
   result here, but Russian is deterministic).
3. Keep Whisper Large v3 Turbo Q8_0 **downloadable but not default**, with an explicit
   note in the UI that on Intel CPUs it takes minutes per phrase and is intended for
   Apple Silicon / offline use (in this test, under heavy load, 4.9 s took 194 s and 21 s
   took 211 s; not re-measured on the product build).
4. Keep the 19-term seeded dictionary and its three layers (vocabulary bias + phonetic
   aliases + canonical terms) — in the actual build they take the mixed-terms clip from
   9/19 to 18/19 and pure terms to 19/19 (A/B in §9). Do not rely on vocabulary bias alone
   (the release app's behaviour). Only residual term error: API heard as "App" in `05`
   ("описал App"); `06` gets "API" right. Consider an alias for "апи"/"эп-пи-ай" and a
   careful context-sensitive "App"→"API" rule, but do not rewrite ordinary English "app".
5. Set expectations in the UI/README using §6.1: on this i5-8210Y the actual build is
   roughly real-time — a warm 5 s phrase ≈ 3–7 s, 30 s ≈ 19–25 s, 60 s ≈ 40–54 s transcribe
   (plus ~10–20 s startup/teardown → 51–75 s wall), getting ~2–3x slower under heavy load
   and 3–6x slower on the first run after boot. The "local, private, no cloud" claim holds;
   "instant" does not on this hardware. Apple Silicon/Metal numbers must be measured
   separately.

### Follow-ups worth doing (not done here)

* Human-recorded Russian test set (2–3 speakers, headset + built-in mic, some noise,
  natural code-switching), with the 19 terms spoken both in English and Russian-accented.
* Test **GigaAM v3 E2E-RNNT Q8_0** (274 MB, Russian-only, catalog: "Best for Russian
  dictation. English may be unreliable") and **Parakeet Ultra** (740 MB) — both are
  obvious candidates for this Intel host and may beat Parakeet V3 on speed and/or Russian
  accuracy. Neither was evaluated here.
* Test Whisper Turbo on `05`/`06`/`07` with the 19-term dictionary (the only way to know
  whether its vocabulary prompt plus the product's alias/canonical layer beats Parakeet's
  bias+alias layer) and `translate_to_english = true` on `07` to confirm translation only
  happens on request.
* Re-run timings on a fully idle machine (no build, no Spotlight indexing) and on Apple
  Silicon/Metal; §9 gives the lower-load product-build numbers, but the machine was still
  at load ~7–13 and two runs of the same clip differed by ~1.5x.
* Re-measure Whisper Turbo on quiet load (it was only measured under load 50–90) and on the
  adapted build, and test its vocabulary prompt on `05`/`06` — its inaccuracy on terms is
  currently untested, and its cost may be ~2x lower on a quiet machine though still slow.

### Limitations of this evaluation (read before quoting numbers)

* **Host**: Intel x86_64 i5-8210Y, 2 cores / 4 threads, 1.6 GHz, 8 GB RAM, macOS 14.8.9;
  CPU-only transcribe-cpp, no Metal. Results do not carry over to Apple Silicon.
* **Contended timings**: §4–§7 timings were collected while the baseline Handy build
  compiled and Spotlight/backup indexed the workspace (load average ~20–110 on 4 threads);
  they are pessimistic by roughly 2–3x. §9 re-measures the product build at load ~7–13,
  where RTF is 0.8–1.8x, but that is still not an idle machine (two runs of the same clip
  differed by ~1.5x). Accuracy is unaffected. One wall time includes ~17 h of machine sleep
  (marked `n/a*`).
* **Synthetic audio**: 8 clips, one voice (`Milena`), no noise/disfluencies; English terms
  Russian-accented; em dash and guillemets removed because `say` speaks them as "бэкслиш";
  numbers/URLs excluded from ground truth. This is a relative comparison and a lower
  bound on difficulty, not a field-accuracy claim.
* **Whisper coverage**: 2 clips only (194 s and 211 s each); long-form, mixed-terms,
  pure-terms and punctuation accuracy for Whisper are unmeasured. Its recommendation rests
  on cost, not on a full accuracy comparison.
* **One run per clip per condition** for Parakeet (`auto` run twice on some clips; same
  text); no confidence intervals. CER/WER are sensitive to the normalization choices
  documented in §3 (hyphen splitting, TTS punctuation, `Лига Роботов` variants).
* **Two binaries**: §4–§7 use the official Handy v0.10.3 x86_64 release app (binary dated
  2026-12-07); §9 uses the actual «Голос» build from the workspace source (bundle binary
  dated 2026-12-20, portable copy). They differ in the dictionary layer (bias + aliases +
  canonical terms vs bias only) and in load conditions — do not mix their numbers. No
  Whisper F16/larger quant was tried; Q8_0 was the catalog default and the planned choice.
  The adapted build was exercised via its CLI only; GUI/live-mic verification is covered in
  `docs/FINAL_REPORT.md` and the audit, not here.

## 9. Addendum — actual «Голос» build (2026-12-20)

The matrix in §4–§7 was measured with the **official Handy v0.10.3 release app** (binary dated
2026-12-07) while the task-1 build was still compiling. Once the build finished, the **actual
«Голос» build** (workspace source + product layer: app id `ru.golos.app`, the 19-term dictionary
implemented as vocabulary bias + deterministic phonetic aliases + canonical-term correction)
was run on all 8 clips with the product defaults: `selected_language = "ru"`, `custom_words` =
the 19 terms, `translate_to_english = false`. Runs used a portable copy of the app bundle
(`scratch/golos-adapted-run/Голос.app`, copied from builder's `scratch/golos-run`; portable mode
keeps data/logs/settings inside the bundle, which avoids the sandboxed log-plugin failure of
the installed app). CLI and flags are identical to §3.

This is the build end users run; **use these numbers for product decisions**, and treat §4–§7
as the older-release comparison.

| clip | CER / WER % | punct F1 | terms (ci / exact) | transcribe s | RTF | load s | wall s | peak RSS MB |
|---|---|---|---|---|---|---|---|---|
| `01_short_5s` | 0.0 / 0.0 | 1.000 | — | 16.98 * | 0.290x | 3.92 | 23.8 | 1163 |
| `02_medium_15s` | 0.4 / 2.6 | 0.857 | — | 11.67 | 1.370x | 0.72 | 12.9 | 1218 |
| `03_long_30s` | 0.0 / 0.0 | 0.909 | — | 18.66 | 1.730x | 0.62 | 19.7 | 1383 |
| `04_long_60s` | 0.8 / 3.6 | 0.889 | — | 39.97 | 1.520x | 0.83 | 51.2 | 1383 |
| `05_mixed_terms` | **0.8 / 3.9** | 1.000 | **18/19 / 18/19** | 22.90 | 1.260x | 0.98 | 24.4 | 1334 |
| `06_pure_terms` | **0.0 / 0.0** | 0.053 | **19/19 / 19/19** | 13.11 | 1.480x | 0.58 | 14.3 | 1235 |
| `07_translation_trap` | **0.3 / 1.8** | 0.909 | **2/2 / 2/2** | 25.92 | 0.810x | 0.73 | 27.1 | 1098 |
| `08_punctuation` | 2.5 / 6.0 | 0.727 | — | 27.59 | 0.880x | 0.82 | 28.9 | 1145 |
| `05_mixed_terms`, A/B **without** `custom_words` | 13.7 / 22.1 | 1.000 | 9/19 / 7/19 | 48.17 | 0.600x | 1.25 | 61.8 | 1288 |

The A/B row is the same audio, model, language and build with `custom_words = []`; its text is
identical to the official release's `ru` output (`кодекс`, `DeepSig Hornes`, `клод-код`,
`джева-скрипт`, `PIS`, `VSVG`, `GTB`, …). With the 19 terms enabled the product output is:

> Сегодня мы обсудим, как Codex и DeepSeek Harness помогают писать код. Я открыл Claude Code и попросил собрать компонент на React и TypeScript. Потом мы добавили анимации в Remotion, проверили JavaScript и Python, а также экспортировали иконки SVG. Изменения я запушил в GitHub, описал App и подключил MCP. Для аналитики рынка используем TradingView и Pine Script, а сделки тестируем на Binance и Bybit. Отдельно в списке есть Delta IS, Лига Роботов и проект Life in Lines.

Only **API → "App"** remains wrong in `05`. In `06` (pure terms) all 19 are exactly right
(`API` included); `06`'s low punctuation F1 is the same commas-vs-periods convention artifact
as in §4 — the words themselves are perfect (CER 0.0 / WER 0.0). `07` is fully Russian with
**no translation** and both names exact (`Лига Роботов`, `Delta IS`; only "компания" vs
"компании" and the colon are off). `08` is unchanged from the release app: punctuation is
still the weak spot (F1 0.727; colon after "итоги" lost, "Да! Проверьте:" merged, etc.).
`01`–`04` are identical to the release app's forced-`ru` output (§4): 0.0–0.8 % CER,
0.0–3.6 % WER.

### 9.1 Timing revision (important)

Load average during these runs was **~6.6–13** on 4 threads (no cargo build). The §6 timings
were collected at load 20–110 and are **load-inflated by roughly 2–3x**:

* 5 s clip: first run after the machine had slept (705 MB weights paged in from disk) took
  **16.98 s** (RTF 0.29x); a warm re-run of the same clip on the adapted build took **2.77 s**
  (RTF **1.76x**). The official release re-run at load ~13 took **5.91 s** (RTF 0.83x).
* 29 s clip: official release re-run at load ~13 = **19.71 s** (RTF 1.47x) vs 64.20 s
  (0.45x) under load ~50–90 yesterday. Adapted build: **15.73–22.90 s** (1.26–1.84x) across
  two runs; no-vocab control 48.17 s (0.60x) at load ~15.
* 60 s clip: adapted **39.97 s** transcribe (RTF 1.52x), wall 51.2 s. The lead's independent
  run of 04 on the product binary: 54.3 s transcribe (RTF 1.12x), wall 75 s, RSS 1.03–1.32 GB.
* RSS on the product build: **1.10–1.38 GB** (lead's run 1.03–1.32 GB).

So on the actual build, a *warm, moderately loaded* machine transcribes **faster than real
time** for long clips (RTF ~0.8–1.8x, i.e. 30 s of speech in ~19–25 s, 60 s in ~40–54 s
transcribe, 51–75 s wall including startup/teardown). Short clips pay ~3–6 s fixed overhead
(5 s → ~3–7 s warm; ~17 s cold after boot). Expect ~2x slower under heavy load or right after
boot, and re-measure on a truly idle machine before quoting absolute latency.

Whisper Turbo was **not** re-measured on the adapted build. Its 194 s / 211 s figures were
taken under the same heavy load; even if a quiet machine halved them (~100 s+ per phrase),
it would remain order-of-magnitude slower than Parakeet and unsuitable for live dictation on
this CPU. Its accuracy advantage on the two measured clips is marginal (`07`: 2.4/3.6 vs
Parakeet 2.7/5.5 on the release app; the adapted build with dictionary beats both at 0.3/1.8).

### 9.2 Other adapted-build texts

`06_pure_terms`:

> Codex, DeepSeek Harness, Claude Code, Remotion, React, TypeScript, JavaScript, Python, SVG, GitHub, API, MCP, TradingView, Pine Script, Binance, Bybit, Delta IS, Лига Роботов, Life in Lines.

`07_translation_trap`:

> Мы не переводим этот текст на английский. Дословный перевод здесь только запутает. Лига Роботов является названием школы, а не фразой про роботов. Delta IS является именем компания, а не английским предложением. Пользователь диктует по-русски, и в тексте должны остаться русские слова, а не их перевод. Проверь, что фраза жди ответа осталась на русском языке.

Raw files: `scratch/model-runs/adapted/<clip>.json` and `.err` (plus `05_novocab.*`,
`summary.json`); the runs are also appended to `scratch/model-runs/results.jsonl` under
model `adapted` and scored in `scores.json` / `score-table.md`.
