# Stardust for Mac

[English](../README.md) · **简体中文** · [日本語](README.ja.md) · [한국어](README.ko.md)

灵感来源于《flOw》，致敬陈星汉（Jenova Chen）先生，在 PSP 版本的《flOw》中渡过了很多欢乐时光。

[下载 0.2.0 屏保](https://github.com/karas-0401/Stardust-for-Mac/releases/download/v0.2.0/Stardust-0.2.0.zip) · [发布记录](https://github.com/karas-0401/Stardust-for-Mac/releases) · [在网页里玩星尘](https://karas.studio/lab/stardust) · [封面插画](../assets/poster.webp)

<p align="center">
  <img src="../assets/ice.gif" width="32%" alt="冰蓝色星云里，星尘游向金色的猎物">
  <img src="../assets/fire.gif" width="32%" alt="火红的星云里，星尘转身追逐发光的生物">
  <img src="../assets/calm.gif" width="32%" alt="宁静星云里，花朵般的生物旋转漂游">
</p>

**Apple 芯片 Mac · macOS 14 及以上 · 离线运行 · 无声 · 非商业使用**

## 安装

1. 下载上面的 ZIP，解压后打开 `Stardust for Mac` 文件夹。升级前请退出「系统设置」并备份旧版。
2. 双击 `Stardust.saver`，按 macOS 提示安装。
3. 在「系统设置」中搜索「屏幕保护程序」，选择 Stardust 并预览。

这是一个使用本地临时签名的试用版，未经 Apple 公证。macOS 可能会拦截下载的插件。遇到这种情况，可以按下方步骤在本机编译。请保留系统的安全保护。

卸载时，先选择其他屏保，再从 `~/Library/Screen Savers/` 或 `/Library/Screen Savers/` 移走安装的 `Stardust.saver`。

## 运行效果

- 每次启动随机选择一个星系和起始等级，偶尔从大爆炸开始。开启「减少动态效果」时跳过大爆炸。
- 主角会自动觅食、进化并进入下一个星系。捕食时主角会短暂停顿，周围的星尘仍在移动。
- 每秒模拟 60 步，目标帧率为 30 fps。画面由 WebGL 2 实时生成，无需联网、登录或操作。
- 同一屏保进程中的多个全屏视图共享一份模拟和同一帧画面。16∶9 的画面居中填满屏幕，显示器比例不同时边缘会有裁切。独立进程间不共享画面，设置预览也单独运行。
- 多屏从 1920×1080 开始，负载持续偏高时逐档降至 1600×900 或 1280×720，恢复后逐档提升。

## 从源码构建

需要 Apple 芯片 Mac、Xcode 工具链、Node.js 24 和 npm。克隆仓库后运行以下命令。

```sh
git clone https://github.com/karas-0401/Stardust-for-Mac.git
cd Stardust-for-Mac
npm ci --ignore-scripts
npm run check
npm run build
```

构建产物为 `out/Stardust.saver` 和 `out/Stardust-0.2.0.zip`，构建过程不会安装插件。

运行 `npm test` 可重新构建并从 ZIP 中加载插件，检查本地签名、许可文件、画面更新、多屏同步、模拟睡眠唤醒和高负载降档。测试需要登录图形桌面，会在临时目录中保留测试截图。实际锁屏效果需在系统中另行试用。

[原生屏保视图](../native/ScreenSaver.m) 负责计时和多屏显示。[场景入口](../src/scene.ts) 驱动[生物模拟](../src/simulation.ts)与[绘制](../src/renderer.ts)。七个星系的生物造型在 [src/beings](../src/beings) 中。

## 许可与署名

Required Notice: Copyright (c) 2026 Karas (https://karas.studio)

本项目按 [PolyForm Noncommercial License 1.0.0](../LICENSE) 公开源码。欢迎个人使用、学习、非商业改编和分享。商业用途请事先联系 [Karas](https://karas.studio) 另行取得授权。

分发全部或部分内容（含修改版）时，请将 [NOTICE](../NOTICE) 中的 `Required Notice:` 署名行和许可全文或[许可链接](https://polyformproject.org/licenses/noncommercial/1.0.0) 一并交给接收者。具体条件以许可原文为准。此许可仅适用于本项目，不涵盖 karas.studio 上的其他作品。第三方组件保留各自的许可。
