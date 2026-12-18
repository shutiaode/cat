# KuroCat 来源与薯条版改动

[上游源码](https://github.com/qianyiai/KuroCat/tree/6e682b619000739fb6e8963e3b8a1d3690ee3cce)来自 qianyiai/KuroCat 5.2.6，提交 `6e682b619000739fb6e8963e3b8a1d3690ee3cce`。本仓库在 [KuroCat/](../KuroCat/) 中保留完整项目目录及[原版说明](../KuroCat/README.md)，并在其中适配 Windows 入口。上游安装脚本和发布包面向原版黑猫。请按[薯条安装说明](../README.md)在仓库根目录构建。

- **共用动画**　[pet.ts](../pet.ts) 直接引入 [KuroCatEngine](../KuroCat/src/catEngine.ts)，复用键盘、按键动画、视线和互动逻辑。薯条的图层、造型和落爪动作在根目录维护。[offline.cjs](./offline.cjs) 在编译时关闭音效及未用角色资源。
- **Windows**　[前端桥接](../windows/desktop.ts) 把薯条的动画接到原版 Tauri 窗口。[Windows 入口](../KuroCat/src-tauri/src/shutiao.rs) 使用原工程的输入事件和密码框保护，向动画页面传递敲击节奏和视线位置。单独设置应用标识、窗口、托盘和单实例锁。薯条入口不启动原版的开机自启、MCP、联机及自动更新服务。
- **Mac**　[Native/](../Native/) 内为 Swift 的桌面宿主，默认使用系统键击次数。两个平台的源码构建均使用同一份 [assets/](../assets/)。

原作者的 [MIT 许可](../KuroCat/LICENSE) 保留在上游目录，根目录也提供 [KuroCat-MIT.txt](../KuroCat-MIT.txt)。其他第三方组件的声明随原项目保留。
