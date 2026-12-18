#!/bin/bash
# 薯条敲键盘 · 使用 macOS 自带工具离线安装
set -euo pipefail
export PATH=/usr/bin:/bin:/usr/sbin:/sbin
die() { printf '%s\n' "$*" >&2; exit 1; }
[[ $# -eq 0 ]] || die "请运行 /bin/bash install.sh，无需参数。"
[[ "$(uname -s)" == Darwin ]] || die "当前只支持 macOS 13 或以上。"
[[ "$EUID" -ne 0 ]] || die "请用自己的普通账户安装，无需 sudo。"
[[ "$HOME" == /* && "$HOME" != / && -d "$HOME" ]] || die "无法确认用户主目录。"
version="$(sw_vers -productVersion)"
[[ "${version%%.*}" -ge 13 ]] || die "需要 macOS 13 或以上。"
case "$(uname -m)" in arm64|x86_64) ;; *) die "目前支持 Apple 芯片和 Intel Mac。" ;; esac

cd -P "$(dirname "$0")"
zip=ShutiaoCat-macOS.zip
name=薯条敲键盘.app
folder="$HOME/Applications"
target="$folder/$name"
bundle=com.github.shutiaode.cat
[[ -f "$zip" && -f SHA256SUMS ]] || die "请完整下载仓库后再安装。"
expected="$(awk 'NF==2 && $2=="ShutiaoCat-macOS.zip" {print $1}' SHA256SUMS)"
[[ "$expected" =~ ^[a-f0-9]{64}$ ]] || die "校验文件无效，已停止。"
actual="$(shasum -a 256 "$zip" | awk '{print $1}')"
[[ "$actual" == "$expected" ]] || die "安装包校验不一致，请重新从原仓库下载。"

check_app() {
    local app="$1" info="$1/Contents/Info.plist"
    [[ -d "$app" && ! -L "$app" && -f "$info" ]] || return 1
    [[ "$(plutil -extract CFBundleIdentifier raw -o - "$info")" == "$bundle" ]] || return 1
    [[ "$(plutil -extract CFBundleShortVersionString raw -o - "$info")" == 1.5.0 ]] || return 1
    [[ -x "$app/Contents/MacOS/ShutiaoKuro" && -s "$app/Contents/Resources/index.html" ]] || return 1
    codesign --verify --strict --all-architectures "$app"
}

mkdir -p "$folder"
if [[ -e "$target" || -L "$target" ]]; then
    check_app "$target" || die "已有同名应用或其他版本，未覆盖。请先确认原应用。"
    printf '已安装同版本，保留现有应用和设置。\n'
else
    stage="$(mktemp -d "$folder/.shutiao.XXXXXXXX")"
    trap 'rm -rf -- "$stage"' EXIT
    ditto -x -k "$zip" "$stage"
    check_app "$stage/$name" || die "应用校验失败，已停止。"
    [[ ! -e "$target" && ! -L "$target" ]] || die "发现同名文件，已停止。"
    mv -n "$stage/$name" "$folder/"
    [[ ! -e "$stage/$name" ]] || die "未能安装，原有内容已保留。"
    printf '安装完成。\n'
fi
printf '应用位置：%s\n' "$target"
printf '请在访达中打开应用，或执行 /usr/bin/open "$HOME/Applications/薯条敲键盘.app"。\n'
