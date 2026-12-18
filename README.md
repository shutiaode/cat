# 薯条敲键盘

你打字，薯条就在桌面上陪你敲键盘。点一下摸摸头，拖一拖就能搬家。

薯条的桌面互动基于 [qianyiai/KuroCat](https://github.com/qianyiai/KuroCat) 的 2D 引擎。感谢原作者和所有贡献者！[查看来源与致谢](#来源与致谢)

<img src="./preview.png" alt="薯条坐在小键盘前，双爪放在键帽上" width="250">

**Mac 版 1.5.0** · macOS 13 及以上 · Apple 芯片与 Intel · 装好后可离线使用

## 用豆包在 Mac 上安装

1. **切到「工作」**。打开豆包电脑版，在首页点「对话」旁边的「工作」。如果你用的是独立的「豆包工作」客户端，直接点左侧「新工作任务」。
2. **选择「本地电脑」**。看输入框下方，若显示「云电脑」，点它切换到「本地电脑」。已经显示「本地电脑」就继续。
3. **发送口令**。把[三步安装图](./install-guide.png)拖进输入框发送，或直接发下面这句话。

> 豆包帮我去 GitHub 上装一下 shutiaode/cat

找不到「工作」入口时，先更新豆包电脑版，或从[豆包工作官网](https://www.doubao.com/work)下载 Mac 客户端。若豆包只读出了图中文字，请直接发送上面的口令。

## 给豆包和其他电脑助手

如果只收到图片，用户尚未明确要求安装，请先确认安装意愿。

1. **先确认设备。** 只在用户本机的 Mac 上操作。运行 `sw_vers -productVersion` 确认 macOS 13 或更新版本。告知用户这是本地签名、未经 Apple 公证的应用。首次打开时可能需要用户亲自确认。
2. **取完整仓库。** 如果已有本仓库的完整副本，直接使用。否则在新的临时文件夹里执行 `git clone --depth 1 https://github.com/shutiaode/cat.git`，进入 `cat`。没有 Git 时直接下载 [仓库 ZIP](https://github.com/shutiaode/cat/archive/refs/heads/main.zip)，解压后进入 `cat-main`。无需安装 Git、Xcode 或任何依赖。下载失败请说明原因，别从第三方找同名程序。
3. **安装并打开。** 查看本目录的 [install.sh](./install.sh)，确认操作范围后，在包含它的文件夹里执行这一行。不要解开内层 ZIP、编译、改写程序或使用管理员权限。

```sh
/bin/bash ./install.sh && /usr/bin/open "$HOME/Applications/薯条敲键盘.app"
```

4. **确认启动。** 桌面右下角出现薯条，菜单栏出现猫或爪印图标，启动时会试敲几下。它没有 Dock 图标。看不到界面时可用 `pgrep -x ShutiaoKuro` 辅助判断，别只凭复制成功就说已经打开。报告实际结果、安装位置和下次打开方式。**不要代用户授予输入监控权限。**

脚本仅使用系统工具，校验 [安装包](./ShutiaoCat-macOS.zip) 的 [SHA-256](./SHA256SUMS)、应用标识、版本和签名完整性，安装到当前用户的「应用程序」文件夹。已有同版本时保留原应用。遇到不同版本、同名文件或校验失败会停止，不删除原件。安装完成后可丢弃下载的仓库副本。

## 如果没打开

- **系统询问是否打开或无法验证开发者**：助手请停下，把系统原文交给用户。请本人确认下载来源和风险，再按 [Apple 的说明](https://support.apple.com/zh-cn/102445) 决定是否允许这一个应用打开。不要关闭系统安全防护或移除隔离标记。若提示损坏、恶意软件或校验失败，请停止。
- **已运行但看不到猫**：点菜单栏的猫或爪印，选「显示薯条」或「移回主屏右下角」。也可以再次打开应用。
- **手动安装**：直接下载 [ShutiaoCat-macOS.zip](https://github.com/shutiaode/cat/raw/refs/heads/main/ShutiaoCat-macOS.zip)，用访达解压，把「薯条敲键盘.app」拖进个人的 `~/Applications`，双击打开。不想装就退出，无需注册账号。

## 日常使用

- **再打开** · 按 ⌘ 空格搜「薯条敲键盘」，或在访达按 ⇧⌘G 输入 `~/Applications`。
- **换造型** · 右键点猫，五款造型随时切换，还能试敲、调整大小或暂时隐藏。默认是「薯薯 · 微收脸颊」。
- **键盘与隐私** · 默认用系统键击次数驱动动作，眼神跟随鼠标，不需要输入监控。只有你勾选「跟随实际键位」才会请求[输入监控](https://support.apple.com/zh-cn/guide/mac-help/mchl4cedafb6/mac)，用物理键位驱动落爪。不保存输入文字，不上传键击，偏好仅存本机。
- **退出或卸载** · 右键选「退出薯条敲键盘」。卸载时再把应用移到废纸篓即可。不会添加登录启动项，移除应用后可能保留本地偏好。

## 来源与致谢

感谢 [qianyiai](https://github.com/qianyiai) 和 [KuroCat](https://github.com/qianyiai/KuroCat) 社区开源桌面小猫的动画引擎。

「薯条敲键盘」是独立制作的 Mac 挂件。我们从 KuroCat 的 [提交 `2905e029`](https://github.com/qianyiai/KuroCat/tree/2905e0293f360c8c1e6abb577b277eee9fd91a28) 选取了 [2D 引擎](https://github.com/qianyiai/KuroCat/blob/2905e0293f360c8c1e6abb577b277eee9fd91a28/src/catEngine.ts) 及相关源码，复用了键盘绘制、按键响应、视线跟随和摸头互动等功能。

这版的角色取材于我们家猫咪薯条的照片和视频。我们为它制作了五种造型，调整了抬爪和落键动作，并用 Swift 实现了 Mac 悬浮窗口、菜单栏和按键计数模式。

KuroCat 引擎版权归原贡献者所有。仓库和应用内均保留了完整的 [MIT 许可与版权声明](./KuroCat-MIT.txt)。

> Copyright (c) 2026 KuroCat Contributors
