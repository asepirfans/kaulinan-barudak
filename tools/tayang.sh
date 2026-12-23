#!/bin/sh
# Menayangkan isi docs/ yang sudah di-commit ke cabang gh-pages.
set -e
git fetch origin gh-pages
c=$(git commit-tree "$(git rev-parse HEAD:docs)" -p FETCH_HEAD -m "${1:-Versi tayang baru}")
git push origin "$c:refs/heads/gh-pages"
