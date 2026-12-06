#!/usr/bin/env bash
# Install Taste Skill (Leonxlnx/taste-skill, MIT) into .claude/skills/design-taste-frontend
# at a pinned, reviewed commit. It is not committed to this repo because it carries ~40 MB of
# sample photos, icons and demo scenes; this script fetches exactly the reviewed commit instead.
#
#   bash scripts/design-toolkit/install-taste-skill.sh          # install or update to the pin
#   bash scripts/design-toolkit/install-taste-skill.sh --check  # exit 1 unless installed at the pin
#
# Review notes for the pinned commit are in docs/DESIGN_TOOLKIT.md. To move the pin, review the
# upstream diff first, then change TASTE_SHA here and in scripts/design-toolkit/skills.lock.json.
set -euo pipefail

TASTE_REPO="https://github.com/Leonxlnx/taste-skill.git"
TASTE_SHA="952435f63acece7d2fcb4b4d3c1786c1c43603e0"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DEST="$ROOT/.claude/skills/design-taste-frontend"
STAMP="$DEST/.installed-commit"

if [[ "${1-}" == "--check" ]]; then
  if [[ -f "$STAMP" && "$(cat "$STAMP")" == "$TASTE_SHA" && -f "$DEST/SKILL.md" ]]; then
    echo "taste-skill: installed at $TASTE_SHA"; exit 0
  fi
  echo "taste-skill: not installed at the pinned commit (run: bash scripts/design-toolkit/install-taste-skill.sh)" >&2
  exit 1
fi

if [[ -f "$STAMP" && "$(cat "$STAMP")" == "$TASTE_SHA" && -f "$DEST/SKILL.md" ]]; then
  echo "taste-skill: already installed at $TASTE_SHA"; exit 0
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

git -C "$TMP" init -q
git -C "$TMP" remote add origin "$TASTE_REPO"
git -C "$TMP" fetch -q --depth 1 origin "$TASTE_SHA"
git -C "$TMP" checkout -q FETCH_HEAD

GOT="$(git -C "$TMP" rev-parse HEAD)"
if [[ "$GOT" != "$TASTE_SHA" ]]; then
  echo "taste-skill: fetched $GOT, expected $TASTE_SHA; refusing to install" >&2
  exit 1
fi
if ! grep -q '^name: design-taste-frontend$' "$TMP/skills/taste-skill/SKILL.md"; then
  echo "taste-skill: unexpected SKILL.md name at the pinned commit; refusing to install" >&2
  exit 1
fi

rm -rf "$DEST"
mkdir -p "$(dirname "$DEST")"
cp -R "$TMP/skills/taste-skill" "$DEST"
cp "$TMP/LICENSE" "$DEST/LICENSE.upstream"
printf '%s\n' "$TASTE_SHA" > "$STAMP"
echo "taste-skill: installed at $TASTE_SHA -> .claude/skills/design-taste-frontend"
