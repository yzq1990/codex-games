#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p reports
python3.12 scripts/studio.py
python3.12 scripts/studio.py --build games/cubetrail
python3.12 scripts/studio.py --run examples/lights
PYTHONPATH=.:scripts python3.12 -m unittest discover -s tests -v
node --test tests/game.test.mjs
node examples/arena/main.mjs
python3.12 scripts/demo.py
node tests/browser.mjs
