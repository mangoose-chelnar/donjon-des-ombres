#!/bin/sh
# Lance le jeu (macOS, Linux) : petit serveur local, avec Node si present, sinon Python 3.
cd "$(dirname "$0")" || exit 1
if command -v node >/dev/null 2>&1; then exec node tools/serveur.mjs; fi
echo "Ouvrez http://localhost:8000 (Ctrl+C pour arreter)"; exec python3 -m http.server 8000
