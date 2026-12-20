#!/bin/bash
# Downloads the pinned model files for «Голос» from Hugging Face into the app data dir.
# Usage: ./download-models.sh            # Parakeet V3 (primary, ~705 MB)
#        ./download-models.sh --whisper  # also Whisper Turbo (~845 MB), optional
set -euo pipefail
DEST="${GOLOS_MODEL_DIR:-$HOME/Library/Application Support/ru.golos.app/models}"
mkdir -p "$DEST"
get() {
  local name="$1" url="$2" size="$3" sha="$4" out="$DEST/$1"
  if [ -f "$out" ] && [ "$(shasum -a 256 "$out" | awk '{print $1}')" = "$sha" ]; then
    echo "OK (already present): $name"; return
  fi
  echo "Downloading $name ($size bytes)…"
  curl -L --fail --retry 3 --progress-bar -o "$out.part" "$url"
  local got; got="$(shasum -a 256 "$out.part" | awk '{print $1}')"
  if [ "$got" != "$sha" ]; then echo "SHA-256 mismatch for $name: $got != $sha" >&2; rm -f "$out.part"; exit 1; fi
  mv "$out.part" "$out"; echo "OK: $out"
}
get "parakeet-tdt-0.6b-v3-Q8_0.gguf" \
  "https://huggingface.co/handy-computer/parakeet-tdt-0.6b-v3-gguf/resolve/85ac09ea12fc4b1112fa76810059364bc6adc9de/parakeet-tdt-0.6b-v3-Q8_0.gguf" \
  "739508576" "5859f77944efcd8eafa23a6350731960b2b55b2203df51f319665c807d802cc7"
if [ "${1:-}" = "--whisper" ]; then
  get "whisper-large-v3-turbo-Q8_0.gguf" \
    "https://huggingface.co/handy-computer/whisper-large-v3-turbo-gguf/resolve/18ada752005f5fddef499256f9a458d0b37a203a/whisper-large-v3-turbo-Q8_0.gguf" \
    "886381728" "257aa7ec9121c22c167d5e2c49e3e76b4ba0e6e27ebc13074eba0a80f8190220"
fi
