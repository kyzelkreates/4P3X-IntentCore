#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
python3 build.py
node QA_extra.js
node QA_meaning.js
