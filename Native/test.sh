#!/bin/bash
# Verify a built app without opening windows. Optionally supply the startup
# report produced by launching that app with --verify /absolute/path.json.
set -euo pipefail
if [[ $# -lt 1 || $# -gt 2 ]]; then
    echo "Usage: $0 /path/to/薯条敲键盘.app [report.json]" >&2
    exit 2
fi
app="$1"
test -s "$app/Contents/Resources/index.html"
/usr/bin/codesign --verify --strict "$app"
"$app/Contents/MacOS/ShutiaoKuro" --self-test
if [[ $# == 2 ]]; then
    readField() {
        /usr/bin/plutil -extract "$1" raw -o - "$2"
    }
    for key in ready visible status.ready styleVerified; do
        [[ "$(readField "$key" "$2")" == "true" ]] || { echo "Not ready: $key" >&2; exit 1; }
    done
    case "$(readField status.style "$2")" in
        default|cartoon|photo) ;;
        *) echo "Unrecognized pet appearance" >&2; exit 1 ;;
    esac
    for key in windowID status.strikes status.frames; do
        [[ "$(readField "$key" "$2")" -gt 0 ]] || { echo "Unexpected value: $key" >&2; exit 1; }
    done
    echo "PASS: visible pet, animation frames, and keyboard demo"
fi
