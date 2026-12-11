#!/usr/bin/env bash
# Sync the site with GitHub: snapshot repos, render banners, push the site,
# update the profile README, and set each repo's homepage link.
# Needs: git, gh (logged in), python3, chromium.
set -euo pipefail
cd "$(dirname "$0")"
USER=duckerssss
SITE=https://$USER.github.io
EMAIL=353075411+$USER@users.noreply.github.com
# Always act as duckerssss, even if another gh account is active.
GH_TOKEN=$(gh auth token -u "$USER")
export GH_TOKEN
[ "$(gh api user --jq .login)" = "$USER" ] || { echo "not $USER, stopping"; exit 1; }

python3 build.py
python3 banners.py

# site
git add -A
if ! git diff --cached --quiet; then
  git -c user.name=$USER -c user.email=$EMAIL commit -q -m "Sync repos"
  git push -q
  echo "site: pushed"
else
  echo "site: no changes"
fi

# profile README
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
git clone -q "https://github.com/$USER/$USER.git" "$tmp/profile"
cp profile-README.md "$tmp/profile/README.md"
if ! git -C "$tmp/profile" diff --quiet; then
  git -C "$tmp/profile" -c user.name=$USER -c user.email=$EMAIL commit -qam "Update project list"
  git -C "$tmp/profile" push -q
  echo "profile: pushed"
else
  echo "profile: no changes"
fi

# repo homepage links, and repos still without a custom social preview
python3 -c "import json;print('\n'.join(r['name'] for r in json.loads(open('data.js').read()[12:].rstrip().rstrip(';'))['repos']))" |
while read -r r; do
  if [ -z "$(gh api "repos/$USER/$r" --jq '.homepage // ""')" ]; then
    gh repo edit "$USER/$r" --homepage "$SITE/$r/" >/dev/null && echo "homepage: set for $r"
  fi
  page=$(curl -s "https://github.com/$USER/$r" || true)
  if [[ "$page" != *'og:image" content="https://repository-images'* ]]; then
    echo "social preview missing: $r (upload og/$r.png in repo Settings > Social preview)"
  fi
done
