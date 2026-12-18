# KuroCat 2D 引擎来源

[qianyiai/KuroCat](https://github.com/qianyiai/KuroCat/tree/2905e0293f360c8c1e6abb577b277eee9fd91a28) 的提交 `2905e0293f360c8c1e6abb577b277eee9fd91a28`。本目录的 `src/` 和 [LICENSE](LICENSE) 取自该提交，保留上游原文。发布挂件时一并保留 MIT 版权与许可。

只选取桌面 2D 引擎 [catEngine.ts](src/catEngine.ts) 所涉及的 TypeScript 文件，使用 esbuild 转译。未引入完整应用、Tauri、三维渲染器、语言包及原角色素材。圣诞围巾的 3D 类型仅由 `import type` 引用，转译时擦除。该子集不用于构建上游完整应用或单独执行全库类型检查。

[offline.cjs](offline.cjs) 是本地构建插件。使用 esbuild 异步 `build`，在 `plugins` 里加入 `require('./upstream/offline.cjs')`。插件以静音接口代替音效，保留按键隐藏提示中文文本，并跳过仅供其他角色使用的四张图片。薯条的角色图由挂件单独提供。
