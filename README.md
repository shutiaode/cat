# 薯条敲键盘 1.6.0 · Agent 安装说明

收到安装请求后，请在用户电脑上从源码构建、安装并启动「薯条敲键盘」。先识别本机系统和架构，再选择合适的工具。五张角色素材在 [assets/](./assets/)，动画入口是 [pet.ts](./pet.ts)。仓库不提供预编译安装包。

## macOS 13 及以上

支持 Apple 芯片和 Intel。准备 Node.js 18+、npm 和 Xcode 命令行工具（Swift 与 macOS SDK）。优先使用已有工具，系统授权由用户本人完成。

### 1. 获取源码

已有最新版源码时直接进入仓库根目录。否则在空目录运行以下命令，也可下载 [源码 ZIP](https://github.com/shutiaode/cat/archive/refs/heads/main.zip) 并解压。

```sh
git clone --depth 1 https://github.com/shutiaode/cat.git
cd cat
```

### 2. 在本机构建

```sh
npm ci --include=dev --include=optional --ignore-scripts --no-audit --no-fund
npm run build:mac
```

第二条命令生成动画页面，编译 Mac 外壳，完成本地签名和自检。成功后得到 `build/薯条敲键盘.app`。

### 3. 安装并打开

首次安装可用以下命令。已有同名应用时先核对标识 `com.github.shutiaode.cat` 和版本。同版可直接打开，升级前保留旧版和用户设置，其他同名应用不要覆盖。

```sh
app="$HOME/Applications/薯条敲键盘.app"
mkdir -p "$HOME/Applications" &&
  test ! -e "$app" && test ! -L "$app" &&
  /usr/bin/ditto "build/薯条敲键盘.app" "$app" &&
  /usr/bin/open "$app"
```

### 4. 验收

确认小猫出现在桌面并试敲，菜单栏有猫或爪印图标。应用没有 Dock 图标。若只能核实进程，请说明画面未确认。向用户报告安装位置和启动结果，失败时说明卡在哪一步。

默认使用系统键击次数，无需输入监控。只有用户主动启用「跟随实际键位」才需要这项权限。应用未经 Apple 公证，遇到安全提示交给用户确认。

## Windows 和 Linux

目前只提供共用动画源码。安装上述 npm 依赖后运行 `npm run build`，可得到内嵌角色素材的 `build/index.html`。完整桌宠还需要本机的透明悬浮窗、输入事件和托盘支持。请向用户说明这个区别，不能把打开网页当作桌宠安装成功。

## 来源与致谢


感谢 [qianyiai/KuroCat](https://github.com/qianyiai/KuroCat) 和社区贡献者。我们选用[提交 `2905e029`](https://github.com/qianyiai/KuroCat/tree/2905e0293f360c8c1e6abb577b277eee9fd91a28) 中的 [2D 引擎](./upstream/src/catEngine.ts) 及相关源码，复用键盘绘制、按键响应、视线跟随和摸头互动。薯条版另行制作了三款造型、抬爪与落键动作，以及 Swift 桌面外壳。

[MIT 许可与版权声明](./KuroCat-MIT.txt) 随应用保留。Copyright (c) 2026 KuroCat Contributors

[粉丝使用指南与群发图](./GUIDE.md)
