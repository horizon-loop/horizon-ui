#!/bin/sh
# Installs the HorizonUI catalog eval into a checkout of a2ui-project/a2ui (its eval/ runs on Inspect AI):
#   catalogs/horizonui/v1/catalog.json         a2ui/catalog.json, with the common_types.json its $refs name
#   catalogs/horizonui/v1/examples/*.json      the shared fixtures, for few-shot runs (dataset `examples`)
#   eval/datasets/horizonui_v1_0.yaml          horizonui_v1_0.yaml (runs under A2UI 1.0)
#
# Usage: a2ui/parity/eval/install.sh <a2ui-checkout>
# Then:  cd <a2ui-checkout>/eval && uv sync --extra frontier
#        uv run main.py --dataset horizonui_v1_0 --strategies direct,express --model anthropic/claude-sonnet-4-5 --profile cloud
# (the judge needs GEMINI_API_KEY; without it add --no-judge for schema + assertion grading only).
# eval/datasets/*.yaml are Transcrypt-encrypted in that repo: do not commit the installed dataset there.
set -eu

if [ $# -ne 1 ] || [ ! -f "$1/eval/main.py" ]; then
  sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'
  exit 2
fi
here=$(cd "$(dirname "$0")" && pwd)
web=$(cd "$here/../../.." && pwd)
dest=$(cd "$1" && pwd)

mkdir -p "$dest/catalogs/horizonui/v1/examples"
cp -f "$web/a2ui/catalog.json" "$web/a2ui/spec/v1_0/common_types.json" "$dest/catalogs/horizonui/v1/"
cp -f "$web"/a2ui/fixtures/*.json "$dest/catalogs/horizonui/v1/examples/"
cp -f "$here/horizonui_v1_0.yaml" "$dest/eval/datasets/horizonui_v1_0.yaml"
echo "installed the HorizonUI catalog and eval into $dest"
