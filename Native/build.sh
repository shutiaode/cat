#!/bin/bash
# 用当前 Mac 的 Swift 工具链构建桌面外壳。只写入工程内的 build 目录。
set -euo pipefail
cd "$(dirname "$0")/.."
[[ "$(uname -s)" == Darwin ]] || { echo "Mac 外壳需要在 macOS 构建。" >&2; exit 1; }
[[ -s build/index.html ]] || { echo "请先执行 npm run build。" >&2; exit 1; }

app="build/薯条敲键盘.app"
if [[ -e "$app" || -L "$app" ]]; then
    if [[ -L "$app" || "$(plutil -extract CFBundleIdentifier raw -o - "$app/Contents/Info.plist" 2>/dev/null || true)" != com.github.shutiaode.cat ]]; then
        echo "构建目录已有其他同名文件，未覆盖。" >&2
        exit 1
    fi
fi
mkdir -p build/modules
stage="$(mktemp -d "$PWD/build/.mac.XXXXXXXX")"
trap 'rm -rf -- "$stage"' EXIT
bundle="$stage/薯条敲键盘.app"
mkdir -p "$bundle/Contents/MacOS" "$bundle/Contents/Resources" "$stage/Cat.iconset"
xcrun swiftc -O -swift-version 5 -target "$(uname -m)-apple-macosx13.0" \
    -module-cache-path "$PWD/build/modules" -framework AppKit -framework WebKit -framework Carbon \
    Native/Input.swift Native/main.swift -o "$bundle/Contents/MacOS/ShutiaoKuro"

for size in 16 32 128 256 512; do
    base="$stage/Cat.iconset/icon_${size}x${size}"
    sips -z "$size" "$size" preview.png --out "$base.png" >/dev/null
    sips -z "$((size*2))" "$((size*2))" preview.png --out "$base@2x.png" >/dev/null
done
cp Native/Info.plist "$bundle/Contents/Info.plist"
if iconutil -c icns "$stage/Cat.iconset" -o "$stage/Shutiao.icns"; then
    cp "$stage/Shutiao.icns" "$bundle/Contents/Resources/"
    plutil -insert CFBundleIconFile -string Shutiao.icns "$bundle/Contents/Info.plist"
else
    echo "iconutil 不可用，本次构建使用系统默认图标。" >&2
fi
cp build/index.html KuroCat-MIT.txt "$bundle/Contents/Resources/"
codesign --force --sign - --timestamp=none "$bundle"
/bin/bash Native/test.sh "$bundle"
if [[ -d "$app" ]]; then
    mv "$app" "$stage/old.app"
fi
if ! mv "$bundle" "$app"; then
    if [[ -d "$stage/old.app" ]]; then mv "$stage/old.app" "$app"; fi
    exit 1
fi
echo "$app"
