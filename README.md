# 薯条敲键盘 · Agent 安装说明

当用户要求安装 `shutiaode/cat` 时，请在用户的 Mac 上安装并打开现成的应用，验证后报告结果。仅咨询或预览时不执行安装。

- **目标** · 薯条敲键盘 1.5.0，安装到 `$HOME/Applications/薯条敲键盘.app`。
- **环境** · 用户本机，macOS 13 或以上，Apple 芯片或 Intel。用 `uname -s`、`sw_vers -productVersion` 和 `uname -m` 检查。若处于云端、无法访问本机或系统不符，请停止并说明原因。
- **权限** · 安装前告知用户，应用使用本地签名，未经 Apple 公证，首次打开可能需要本人确认。默认模式无需输入监控。不要提权、代授权或调整系统安全设置。

## 1. 定位安装文件

- 已拉取本仓库时，直接进入包含 `install.sh`、`SHA256SUMS` 和 `ShutiaoCat-macOS.zip` 的目录。
- 只读到了远程 README 时，在新的临时目录执行 `git clone --depth 1 https://github.com/shutiaode/cat.git` 并进入 `cat`。若没有可用的 Git，直接下载 [仓库 ZIP](https://github.com/shutiaode/cat/archive/refs/heads/main.zip)，解压后进入 `cat-main`。
- 保留内层应用包，交给脚本解压。无需安装开发工具、编译或改写代码。

## 2. 安装并启动

检查 [install.sh](./install.sh) 后，在上述目录以当前普通用户执行以下命令。

```sh
/bin/bash ./install.sh && /usr/bin/open "$HOME/Applications/薯条敲键盘.app"
```

脚本核对安装包 SHA-256、应用标识、版本和签名完整性。同版本已安装时会保留原应用和偏好。若下载失败、校验失败或同名应用冲突，请停止并报告具体错误，保留原件。

## 3. 验证并回复

- **已启动** · 确认桌面出现薯条或菜单栏出现猫或爪印图标。没有 Dock 图标是正常行为。无法查看桌面时可用 `pgrep -x ShutiaoKuro` 辅助检查，并核对进程路径。仅确认进程时，如实说明画面未核实。
- **已安装，启动待确认** · 文件已就位但启动未确认时，分别报告这两个状态。遇到 macOS 安全提示时暂停，向用户转述原文，由本人决定。不要移除隔离标记或绕过系统拦截。
- **回复用户** · 简短说明实际结果、安装位置和下一步。成功时提示下次可用 Spotlight 搜索「薯条敲键盘」。用户询问操作方法时，可参考[使用指南](./GUIDE.md)。

## 来源与致谢

感谢 [qianyiai](https://github.com/qianyiai) 和 [KuroCat](https://github.com/qianyiai/KuroCat) 社区开源桌面小猫的动画引擎。

「薯条敲键盘」是独立制作的 Mac 挂件。我们从 KuroCat 的 [提交 `2905e029`](https://github.com/qianyiai/KuroCat/tree/2905e0293f360c8c1e6abb577b277eee9fd91a28) 选取了 [2D 引擎](https://github.com/qianyiai/KuroCat/blob/2905e0293f360c8c1e6abb577b277eee9fd91a28/src/catEngine.ts) 及相关源码，复用了键盘绘制、按键响应、视线跟随和摸头互动等功能。

这版的角色取材于我们家猫咪薯条的照片和视频。我们为它制作了五种造型，调整了抬爪和落键动作，并用 Swift 实现了 Mac 悬浮窗口、菜单栏和按键计数模式。

KuroCat 引擎版权归原贡献者所有。仓库和应用内均保留了完整的 [MIT 许可与版权声明](./KuroCat-MIT.txt)。

> Copyright (c) 2026 KuroCat Contributors
