# 薯条敲键盘 · 给豆包和其他安装助手

用户要安装 `shutiaode/cat` 时，请在用户的电脑上构建、安装并打开薯条，最后核对桌面上的小猫。按系统选下面一条路径。首次构建需要联网，运行时可离线。当前薯条版本为 1.6.0。若用户已安装同版，直接打开并验收。

**从本仓库根目录开始。** 使用 `shutiaode/cat` 根目录的脚本和素材。已有最新源码可跳过下载。否则运行以下两行，或下载[完整源码 ZIP](https://github.com/shutiaode/cat/archive/refs/heads/main.zip) 并解压。

```sh
git clone --depth 1 https://github.com/shutiaode/cat.git
cd cat
```

## Windows 10 / 11

**准备环境**　Node.js 22 LTS 或兼容版本、npm、Rust stable（MSVC，含 Cargo）、Visual Studio 的「使用 C++ 的桌面开发」和 Windows SDK、Edge WebView2。按[官方环境说明](https://v2.tauri.app/start/prerequisites/#windows)补齐本机缺少的组件。

**构建、安装并打开**　在仓库根目录用 PowerShell 依次运行。首次编译 Rust 依赖可能需要几分钟。若工具等待超时，先检查原构建进程和日志，避免重复启动。

```powershell
npm.cmd ci --include=dev --include=optional --ignore-scripts --no-audit --no-fund
npm.cmd run install:windows
```

第二条命令会调用原版 Tauri 构建入口 `npm run tauri:build`，生成薯条的程序，复制到 `%LOCALAPPDATA%\Programs\ShutiaoCat\ShutiaoCat.exe`，在开始菜单创建「薯条敲键盘」快捷方式并启动。无需管理员权限安装应用本身。

<details>
<summary>分步构建与排查</summary>

- 只构建用 `npm.cmd run tauri:build`。默认产物在 `KuroCat\src-tauri\target\release\ShutiaoCat.exe`。
- 构建成功后单独安装用 `node windows/install.cjs`。若已有同名程序或快捷方式，先核对目标。安装目录里已经有程序时，优先检查现有版本，无需重新编译。
- 找不到 `link.exe` 时检查 Visual Studio C++ 工具和 Windows SDK。提示 WebView2 缺失时使用[微软官方运行时](https://developer.microsoft.com/microsoft-edge/webview2/)。
- 薯条版由根目录脚本加载 [KuroCat](./KuroCat/) 工程。上游官网的一键安装命令下载的是原版黑猫。

</details>

## macOS 13 及以上

使用现有 Swift 外壳，兼容 Apple 芯片与 Intel。需要 Node.js 18+、npm 和 Xcode 命令行工具。构建命令会完成本地签名与自检。

```sh
npm ci --include=dev --include=optional --ignore-scripts --no-audit --no-fund
npm run build:mac
```

构建通过后，首次安装到个人应用程序目录。

```sh
app="$HOME/Applications/薯条敲键盘.app"
mkdir -p "$HOME/Applications" &&
  test ! -e "$app" && test ! -L "$app" &&
  /usr/bin/ditto "build/薯条敲键盘.app" "$app" &&
  /usr/bin/open "$app"
```

## 验收

- 首次启动应看到小猫在屏幕右下角试敲。Windows 看系统托盘，Mac 看菜单栏。右键小猫，确认有「默认薯条」「蓬松薯条」「真实薯条」三款造型。
- 升级前保留旧版和设置，遇到其他同名应用不要覆盖。系统安全提示由用户本人确认。默认模式无需代用户开启输入监控。
- 告诉用户实际安装位置、下次如何启动及验收结果。只能核实进程时说明画面未确认。失败时报告出错步骤和原始报错。若打开的是原版黑猫，请检查是否误用了上游安装脚本。

## 来源与致谢

感谢 [qianyiai/KuroCat](https://github.com/qianyiai/KuroCat) 的原作者及社区贡献者。仓库内的 [KuroCat](./KuroCat/) 基于上游 [5.2.6 · 6e682b6](https://github.com/qianyiai/KuroCat/tree/6e682b619000739fb6e8963e3b8a1d3690ee3cce)。Windows 版沿用其 Tauri 工程、全局输入与密码框保护，两个平台共用其 2D 引擎和薯条的五张素材。[改动说明](./upstream/README.md) · [MIT 许可](./KuroCat-MIT.txt)

Copyright (c) 2026 KuroCat Contributors

[粉丝使用指南](./GUIDE.md)
