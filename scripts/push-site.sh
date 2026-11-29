#!/usr/bin/env bash
# Publie le dossier site/ seul dans le dépôt Lamoun-site (site web public + espace agences).
set -euo pipefail
cd "$(dirname "$0")/.."
REMOTE="${SITE_REMOTE:-https://github.com/superlunette75-jpg/Lamoun-site.git}"
SPLIT=$(git subtree split --prefix=site main 2>/dev/null | tail -1 | grep -oE "[0-9a-f]{40}")
git push --force "$REMOTE" "${SPLIT}:refs/heads/main"
echo "site/ publié sur $REMOTE (main)"
