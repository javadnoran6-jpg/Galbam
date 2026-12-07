#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail

echo "=== Javad & Paria APK Builder (Termux + GitHub Actions) ==="

if ! command -v git >/dev/null 2>&1 || ! command -v gh >/dev/null 2>&1; then
  echo "Installing git and GitHub CLI (gh)..."
  pkg update -y
  pkg install -y git gh
fi

if ! gh auth status >/dev/null 2>&1; then
  echo "Please sign in to your GitHub account:"
  gh auth login -h github.com -p https -w
fi

REPO_NAME="${1:-javad-paria-game}"

if [ ! -d ".git" ]; then
  git init -b main
fi

if ! git config user.name >/dev/null 2>&1; then
  git config user.name "Paria"
fi
if ! git config user.email >/dev/null 2>&1; then
  git config user.email "p94179198@gmail.com"
fi

git add .
git commit -m "Build Javad & Paria Android APK" || true

if ! git remote get-url origin >/dev/null 2>&1; then
  gh repo create "$REPO_NAME" --public --source=. --remote=origin --push
else
  git push -u origin HEAD:main
fi

echo "Waiting for GitHub Actions to start building APK..."
sleep 6
RUN_ID="$(gh run list --workflow=android-apk.yml --limit 1 --json databaseId -q '.[0].databaseId')"
if [ -n "$RUN_ID" ]; then
  gh run watch "$RUN_ID" --exit-status
fi

OUT_DIR="."
if [ -d "/sdcard/Download" ] && [ -w "/sdcard/Download" ]; then
  OUT_DIR="/sdcard/Download"
fi

echo "Downloading JavadAndParia.apk to $OUT_DIR ..."
if gh release download latest-apk -p "JavadAndParia.apk" -D "$OUT_DIR" --clobber 2>/dev/null; then
  echo "SUCCESS! APK saved at: $OUT_DIR/JavadAndParia.apk"
else
  gh run download "$RUN_ID" -n "JavadAndParia-Android-APK" -D "$OUT_DIR"
  echo "SUCCESS! APK downloaded to: $OUT_DIR/JavadAndParia.apk"
fi
