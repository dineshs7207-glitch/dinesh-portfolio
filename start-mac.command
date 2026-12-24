#!/bin/bash
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null; then
  echo "Node.js is not installed. Install the LTS version from https://nodejs.org then run this again."
  exit 1
fi
node scripts/local.mjs
