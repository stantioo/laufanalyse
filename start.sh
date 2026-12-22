#!/usr/bin/env bash
# Installiert, was fehlt, und startet die Analyse. Ein abgebrochener Aufruf lässt sich mit demselben Befehl fortsetzen.
cd "$(dirname "$0")" || exit 1
PY=$(command -v python3 || command -v python)
if ! "$PY" -c "import numpy, scipy, cv2, onnxruntime, imageio_ffmpeg" 2>/dev/null; then
  echo "Pakete werden installiert"
  "$PY" -m pip install -q -r requirements.txt 2>/tmp/pip.log || "$PY" -m pip install -q --break-system-packages -r requirements.txt 2>/tmp/pip.log \
    || { tail -5 /tmp/pip.log; echo "ABBRUCH: Die Pakete ließen sich nicht installieren."; exit 1; }
fi
exec "$PY" -m laufanalyse "$@"
