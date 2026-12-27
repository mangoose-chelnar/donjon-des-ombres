#!/bin/sh
# Lance le jeu (macOS, Linux) : petit serveur local, puis ouvrir http://localhost:8000
cd "$(dirname "$0")" && echo "Ouvrez http://localhost:8000 (Ctrl+C pour arreter)" && python3 -m http.server 8000
