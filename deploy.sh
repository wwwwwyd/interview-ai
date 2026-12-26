#!/usr/bin/env bash
set -e

repo_url="$(git remote get-url origin)"

rm -rf dist
npm run build

cd dist
git init -b pages
git add -A
git commit -m '静态托管'
git push -f "$repo_url" pages
cd ..
