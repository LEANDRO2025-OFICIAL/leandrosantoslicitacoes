#!/usr/bin/env bash
# Gera o hub LS AGI (ls-agi/) e confere links. Uso: bash _fonte/ls-agi/roda.sh [pasta-de-capturas]
set -e
D=$(cd "$(dirname "$0")" && pwd); R="$D/../../ls-agi"; S="${1:-/tmp}"
python3 "$D/gen.py" "$R" >/dev/null
python3 "$D/links.py" "$R"
echo "Teste visual: (cd \"$D\" && NODE_PATH=\$(npm root -g) node teste.js x \"$S\") com o site servido em http.server, como em teste.js"
