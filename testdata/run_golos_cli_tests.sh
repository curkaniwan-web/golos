#!/bin/bash
# Runs the built «Голос» binary headlessly on the synthetic test corpus.
# Usage: testdata/run_golos_cli_tests.sh "/Applications/Голос.app/Contents/MacOS/<binary>"
# Uses the real user HOME and the models in ~/Library/Application Support/ru.golos.app.
set -u
BIN="${1:?path to the app executable}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/logs/final-cli"
mkdir -p "$OUT"
MODEL="${GOLOS_TEST_MODEL:-handy-computer/parakeet-tdt-0.6b-v3-gguf/parakeet-tdt-0.6b-v3-Q8_0.gguf}"
for wav in "$ROOT"/testdata/audio/*.wav; do
  name="$(basename "$wav" .wav)"
  echo "== $name"
  /usr/bin/time -l "$BIN" --transcribe-file "$wav" --model "$MODEL" --json \
    >"$OUT/$name.out.json" 2>"$OUT/$name.err.txt"
  rc=$?
  echo "exit=$rc"
  python3 - "$OUT/$name.out.json" "$OUT/$name.err.txt" <<'PY'
import json, re, sys
out, err = sys.argv[1], sys.argv[2]
try:
    d = json.load(open(out))
    e = open(err, errors="replace").read()
    m = re.search(r"(\d+)\s+maximum resident set size", e)
    rss = int(m.group(1)) / (1024*1024) if m else 0
    wall = re.search(r"([\d.]+)\s+real", e)
    print(f"audio={d['audio_secs']:.2f}s load={d['load_ms']}ms transcribe={d['best_ms']}ms "
          f"rtf={d['rtf']:.2f}x backend={d['bound_backend']} peakRSS={rss:.0f}MB wall={wall.group(1) if wall else '?'}s")
    print("text:", d["text"])
except Exception as ex:
    print("PARSE FAIL:", ex)
    print(open(out, errors="replace").read()[:500])
    print(open(err, errors="replace").read()[-800:])
PY
done
