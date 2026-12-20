#!/bin/bash
# Regenerate the TTS audio for the "Голос" ASR evaluation with macOS `say`.
#
#   bash testdata/generate_audio.sh
#
# Requires the Russian voice "Milena" (ru_RU). Writes 16 kHz mono 16-bit PCM WAV
# directly from `say --data-format=LEI16@16000` (no afconvert step needed; the
# files were verified with `afinfo`). Ground truth is testdata/transcripts/<id>.txt.
#
# TTS LIMITS (important when reading test results):
#  * The audio is synthetic, not human dictation: no breath, no disfluencies,
#    no room noise, and English terms are pronounced by a Russian voice.
#  * `say -v Milena` VERBALIZES an em dash (—) and guillemets (« ») as
#    "бэкслиш" / "бэкслэш". Those characters were therefore removed from the
#    TTS scripts; punctuation here is limited to marks the voice treats as
#    prosody/ silence (, . : ; ? ! ( ) hyphen). Em dash and quote marks cannot
#    be evaluated with this TTS and need human recordings.
#  * Numbers/URLs were left out of the ground truth for the same reason: the
#    voice speaks them in words, so written-form normalization would be an
#    artifact rather than an ASR error.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p audio
for f in transcripts/*.txt; do
  id=$(basename "$f" .txt)
  rate=180
  [ "$id" = "06_pure_terms" ] && rate=160
  say -v Milena -r "$rate" --data-format=LEI16@16000 -o "audio/$id.wav" -f "$f"
done
for f in audio/*.wav; do
  printf '%-24s %ss\n' "$(basename "$f")" "$(afinfo "$f" | awk '/estimated duration/{print $3}')"
done
