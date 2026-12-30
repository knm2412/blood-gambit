#!/bin/bash
# Puts the committed web folder on https://knm2412.github.io/blood-gambit/
set -e; cd "$(dirname "$0")"; v=$(git rev-parse --short HEAD); export GIT_INDEX_FILE=$(mktemp -u); trap 'rm -f "$GIT_INDEX_FILE"' EXIT
git read-tree HEAD:web; git update-index --add --cacheinfo 100644,"$(git hash-object -w --stdin </dev/null)",.nojekyll
# The version on every script makes browsers fetch the new ones together.
page=$(git show HEAD:web/index.html | sed "s/\.js\"/.js?v=$v\"/g" | git hash-object -w --stdin); git update-index --cacheinfo "100644,$page,index.html"
git fetch -q origin gh-pages; c=$(git commit-tree "$(git write-tree)" -p FETCH_HEAD -m "Site from $v

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"); git push -q origin "$c:refs/heads/gh-pages"; echo "site $v sent"
