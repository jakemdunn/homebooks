#!/usr/bin/env bash
# Builds Homebooks for Firefox in production mode and installs it into
# Firefox Developer Edition's default profile, replacing the copy there.
#
# Firefox loads unpacked add-ons from the profile's extensions/ folder only
# at startup, so this quits Developer Edition (its session is restored on
# relaunch), swaps the files, and opens it again.
#
# The profile must allow unsigned add-ons: set xpinstall.signatures.required
# to false in about:config (Developer Edition honours it; release Firefox
# doesn't).
#
# Override the profile with HOMEBOOKS_FIREFOX_PROFILE=/path/to/profile.
set -euo pipefail

APP_NAME="Firefox Developer Edition"
APP_BINARY="/Applications/${APP_NAME}.app/Contents/MacOS/firefox"
FIREFOX_DIR="${HOME}/Library/Application Support/Firefox"
PROFILE_NAME="dev-edition-default"

root="$(cd "$(dirname "$0")/.." && pwd)"
out_dir="dist/release/firefox"

find_profile() {
  if [[ -n "${HOMEBOOKS_FIREFOX_PROFILE:-}" ]]; then
    echo "$HOMEBOOKS_FIREFOX_PROFILE"
    return
  fi
  # The Path= line of the [ProfileN] section whose Name= is PROFILE_NAME.
  local path
  path="$(awk -F= -v name="$PROFILE_NAME" '
    /^\[/ { found = 0 }
    $1 == "Name" && $2 == name { found = 1 }
    found && $1 == "Path" { print $2; exit }
  ' "$FIREFOX_DIR/profiles.ini")"
  [[ -n "$path" ]] || {
    echo "No profile named $PROFILE_NAME in $FIREFOX_DIR/profiles.ini" >&2
    exit 1
  }
  echo "$FIREFOX_DIR/$path"
}

profile="$(find_profile)"
[[ -d "$profile" ]] || { echo "Profile not found: $profile" >&2; exit 1; }

addon_id="$(node -p 'require(process.argv[1]).browser_specific_settings.gecko.id' "$root/src/manifest.json")"
target="$profile/extensions/$addon_id"

echo "==> Building for Firefox into $out_dir"
(cd "$root" && TARGET=firefox OUT_DIR="$out_dir" pnpm build)

firefox_running() { pgrep -qf "$APP_BINARY"; }

if firefox_running; then
  echo "==> Quitting $APP_NAME"
  osascript -e "quit app \"$APP_NAME\""
  for _ in $(seq 1 30); do
    firefox_running || break
    sleep 1
  done
  if firefox_running; then
    echo "$APP_NAME is still running after 30s; close it and run this again." >&2
    exit 1
  fi
fi

echo "==> Installing into $target"
mkdir -p "$target"
rsync -a --delete "$root/$out_dir/" "$target/"
# Firefox spots a changed unpacked add-on by its manifest's modified time.
touch "$target/manifest.json"

echo "==> Opening $APP_NAME"
open -a "$APP_NAME"
