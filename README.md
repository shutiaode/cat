# 薯条敲键盘

<img align="right" src="./preview.png" width="128" alt="薯条坐在键盘前">

薯条敲键盘是一款适用于 Windows 和 macOS 的桌面宠物。打字时，薯条会跟着节奏敲键盘，视线也会跟随鼠标。支持拖动、摸头和切换三种造型。

**1.6.0** · [Windows](#windows) · [macOS](#macos) · [分享指引](./GUIDE.md) · [来源与致谢](#来源与致谢)

## 从源码安装

首次构建需要联网下载依赖，安装后可离线运行。已有源码可跳过下载，直接进入仓库根目录。

```sh
git clone --depth 1 https://github.com/shutiaode/cat.git
cd cat
```

也可以下载[源码 ZIP](https://github.com/shutiaode/cat/archive/refs/heads/main.zip)，解压后进入 `cat-main`。以下命令均在根目录执行，使用与当前系统对应的一组即可。`KuroCat/` 是上游工程目录，薯条的构建入口在根目录的 [package.json](./package.json)。

### Windows

**系统要求**　Windows 10 或 11，Microsoft Edge WebView2 运行时。

**构建依赖**　Node.js 22、npm、Rust stable（MSVC 工具链，含 Cargo）、Visual Studio Build Tools 的「使用 C++ 的桌面开发」工作负载及 Windows SDK。详见 [Tauri 环境配置](https://v2.tauri.app/start/prerequisites/#windows)。

在 PowerShell 中依次执行以下命令。

```powershell
npm.cmd ci --include=dev --include=optional --ignore-scripts --no-audit --no-fund
npm.cmd run install:windows
```

`install:windows` 调用 Tauri 编译应用，安装到当前用户目录，创建开始菜单快捷方式并启动。首次编译 Rust 依赖可能需要几分钟。

- 安装路径为 `%LOCALAPPDATA%\Programs\ShutiaoCat\ShutiaoCat.exe`。
- 再次启动时，在开始菜单搜索「薯条敲键盘」。

<details>
<summary>分步构建与安装</summary>

安装 npm 依赖后，运行 `npm.cmd run tauri:build` 仅编译程序。默认输出为 `KuroCat\src-tauri\target\release\ShutiaoCat.exe`。

运行 `node windows/install.cjs` 安装并启动已有构建。只安装时可加 `--no-launch`。若提示快捷方式创建失败，先检查安装路径中的可执行文件。

</details>

### macOS

**系统要求**　macOS 13 或更高版本，支持 Apple 芯片和 Intel 处理器。

**构建依赖**　Node.js 18 或更高版本、npm、Xcode 命令行工具（含 Swift 和 macOS SDK）。

在终端中执行以下命令构建应用。构建脚本会完成本地签名和自检，输出 `build/薯条敲键盘.app`。

```sh
npm ci --include=dev --include=optional --ignore-scripts --no-audit --no-fund
npm run build:mac
```

构建成功后，首次安装到当前用户的应用程序目录并打开。

```sh
app="$HOME/Applications/薯条敲键盘.app"
mkdir -p "$HOME/Applications" &&
  test ! -e "$app" && test ! -L "$app" &&
  /usr/bin/ditto "build/薯条敲键盘.app" "$app" &&
  /usr/bin/open "$app"
```

再次启动时，按 `⌘ 空格` 搜索「薯条敲键盘」。本机构建的应用未经 Apple 公证。如遇系统安全提示，请参阅 [Apple 的说明](https://support.apple.com/zh-cn/102445)。

## 验证安装

首次启动时，薯条会出现在屏幕右下角并试敲几下。右键点击小猫，选择「试敲几下」即可检查动画。菜单中可切换「默认薯条」「蓬松薯条」和「真实薯条」。

- **找不到窗口**　从 Windows 系统托盘或 Mac 菜单栏打开小猫菜单，选择「移回主屏右下角」。Mac 版不显示 Dock 图标。
- **已有安装**　首次安装命令不会覆盖同名程序。如果已安装当前版本，直接从上述位置启动即可。升级前请退出并备份旧版。
- **构建中断**　先检查编译进程是否仍在运行。Windows 缺少 `link.exe` 时检查 C++ 生成工具和 Windows SDK，缺少 WebView2 时安装[微软官方运行时](https://developer.microsoft.com/microsoft-edge/webview2/)。

## 卸载

先从托盘或菜单栏退出薯条。Windows 下删除安装目录中的 `ShutiaoCat.exe`、`KuroCat-MIT.txt` 和开始菜单中的「薯条敲键盘」快捷方式。macOS 下将 `~/Applications/薯条敲键盘.app` 移到废纸篓。

## 输入与隐私

Windows 版使用本机键鼠事件驱动动画，传给动画页面的是敲击节奏和鼠标相对位置。Mac 版默认使用系统键击次数，只有主动开启「跟随实际键位」才申请输入监控权限。应用不保存输入文字。

## 来源与致谢

感谢 [qianyiai/KuroCat](https://github.com/qianyiai/KuroCat) 的原作者和社区贡献者。两个平台共用 KuroCat 的 2D 引擎和薯条的角色素材。Windows 版沿用上游 Tauri 工程、输入事件处理和密码框保护，Mac 版使用 Swift 实现桌面窗口和菜单栏。

[上游版本 5.2.6 · 6e682b6](https://github.com/qianyiai/KuroCat/tree/6e682b619000739fb6e8963e3b8a1d3690ee3cce) · [适配说明](./upstream/README.md) · [KuroCat MIT 许可](./KuroCat-MIT.txt)

Copyright (c) 2026 KuroCat Contributors
