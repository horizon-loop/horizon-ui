#!/usr/bin/env bash
# Publish @horizonloop/ui, @horizonloop/a2ui, @horizonloop/a2ui-agent and @horizonloop/mcp from a clean checkout of main.
#
#   npm run release:npm              publish all four (npm asks for a one-time code when the account needs one)
#   npm run release:npm -- --dry-run build and pack all four, upload nothing
#
# A package whose version is already on npm is skipped, so a run that failed half way can be repeated.
set -euo pipefail

cd "$(dirname "$0")/.."

dry_run=""
for arg in "$@"; do
  case "$arg" in
    --dry-run) dry_run="--dry-run" ;;
    *) echo "unknown option: $arg (only --dry-run)" >&2; exit 2 ;;
  esac
done

say() { printf '\n== %s\n' "$*"; }
fail() { printf 'error: %s\n' "$*" >&2; exit 1; }

say "Checking the checkout"
[ "$(git rev-parse --abbrev-ref HEAD)" = "main" ] || fail "not on main"
[ -z "$(git status --porcelain)" ] || fail "uncommitted changes; commit or stash them first"

version=$(node -p 'require("./package.json").version')
a2ui_version=$(node -p 'require("./packages/a2ui/package.json").version')
a2ui_peer=$(node -p 'require("./packages/a2ui/package.json").peerDependencies["@horizonloop/ui"]')
[ "$a2ui_version" = "$version" ] || fail "@horizonloop/a2ui is $a2ui_version, @horizonloop/ui is $version"
[ "$a2ui_peer" = "^$version" ] || fail "@horizonloop/a2ui peers on @horizonloop/ui $a2ui_peer, expected ^$version"
echo "version $version at $(git rev-parse --short HEAD)"

published() { npm view "$1@$version" version >/dev/null 2>&1; }

if [ -z "$dry_run" ]; then
  say "Checking the npm login"
  npm whoami >/dev/null 2>&1 || fail "not logged in to npm; run: npm login"
  echo "logged in as $(npm whoami)"
fi

say "Installing exactly the locked dependencies"
npm ci --ignore-scripts

say "Checking known vulnerabilities"
node scripts/audit.mjs

say "@horizonloop/ui $version"
if published @horizonloop/ui; then
  echo "already on npm, skipped"
else
  # prepublishOnly builds dist/ and runs the test suite before anything is uploaded.
  npm publish --access public $dry_run
fi

say "@horizonloop/a2ui $version"
if published @horizonloop/a2ui; then
  echo "already on npm, skipped"
else
  npm run a2ui:build
  npm publish -w @horizonloop/a2ui --access public $dry_run
fi

# The agent packages: the kit builds on @horizonloop/a2ui; the MCP server bundles the docs data and needs dist/horizon-ui.css.
say "@horizonloop/a2ui-agent $version"
if published @horizonloop/a2ui-agent; then
  echo "already on npm, skipped"
else
  npm run build -w @horizonloop/a2ui-agent
  npm publish -w @horizonloop/a2ui-agent --access public $dry_run
fi

say "@horizonloop/mcp $version"
if published @horizonloop/mcp; then
  echo "already on npm, skipped"
else
  [ -f dist/horizon-ui.css ] || npm run build
  npm run build -w @horizonloop/mcp
  npm run smoke -w @horizonloop/mcp
  npm publish -w @horizonloop/mcp --access public $dry_run
fi

if [ -n "$dry_run" ]; then
  say "Dry run done: nothing was uploaded"
  exit 0
fi

say "Checking the registry"
for pkg in @horizonloop/ui @horizonloop/a2ui @horizonloop/a2ui-agent @horizonloop/mcp; do
  for _ in 1 2 3 4 5 6; do
    published "$pkg" && break
    sleep 10
  done
  published "$pkg" && echo "$pkg@$version is live" || fail "$pkg@$version is not visible on npm yet; check again with: npm view $pkg version"
done
