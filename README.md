# Stardust for Mac

**English** · [简体中文](docs/README.zh-CN.md) · [日本語](docs/README.ja.md) · [한국어](docs/README.ko.md)

I spent many happy hours playing *flOw* on my PSP. That game inspired me to make Stardust as a tribute to Jenova Chen (陈星汉).

[Download the screen saver (0.2.0)](https://github.com/karas-0401/Stardust-for-Mac/releases/download/v0.2.0/Stardust-0.2.0.zip) · [Releases](https://github.com/karas-0401/Stardust-for-Mac/releases) · [Play Stardust on the web](https://karas.studio/lab/stardust) · [Cover art](assets/poster.webp)

<p align="center">
  <img src="assets/ice.gif" width="32%" alt="A tiny swimmer approaches golden prey in an icy blue nebula">
  <img src="assets/fire.gif" width="32%" alt="A glowing swimmer turns to chase a creature in a fiery red nebula">
  <img src="assets/calm.gif" width="32%" alt="A flower-like creature spins and drifts through a quiet nebula">
</p>

**Mac with Apple silicon · macOS 14 or later · Offline · Silent · Noncommercial use**

## Installation

1. Download the ZIP file, extract it and open the `Stardust for Mac` folder. If you’re upgrading, quit System Settings and back up your current screen saver first.
2. Double-click `Stardust.saver` and follow the macOS installation prompts.
3. Search for “Screen Saver” in System Settings, select Stardust and preview it.

This preview build is ad hoc signed and has not been notarized by Apple. If macOS blocks it, you can build it locally using the instructions below. Leave your system’s security protections enabled.

To uninstall, select another screen saver, then move `Stardust.saver` out of `~/Library/Screen Savers/` or `/Library/Screen Savers/`, depending on where you installed it.

## How it works

- Each session starts in one of seven galaxies at a random level. Occasionally it opens with the Big Bang. Turning on Reduce Motion skips that sequence.
- The little swimmer finds food, grows and moves on to the next galaxy on its own. It pauses briefly with each bite while the stardust around it keeps moving.
- WebGL 2 renders the scene in real time. The simulation runs at 60 steps per second and targets 30 fps. No connection, account or input is required.
- Full-screen views in the same screen saver process share one simulation and display the same frame. The 16∶9 image fills each display from the center, cropping the edges on other aspect ratios. Separate processes and the System Settings preview run independently.
- With multiple displays, rendering starts at 1920×1080. Under sustained load it steps down to 1600×900, then 1280×720. It steps back up as the load eases.

## Build from source

You’ll need a Mac with Apple silicon, the Xcode toolchain, Node.js 24 and npm.

```sh
git clone https://github.com/karas-0401/Stardust-for-Mac.git
cd Stardust-for-Mac
npm ci --ignore-scripts
npm run check
npm run build
```

The build creates `out/Stardust.saver` and `out/Stardust-0.2.0.zip` without installing the screen saver.

While logged in to the macOS desktop, run `npm test` to rebuild and load the plug-in from the ZIP. It checks the local signature, license files, frame updates, display synchronization, simulated sleep and wake, and resolution changes under load. The test saves screenshots in a temporary directory. Check the actual Lock Screen separately on your Mac.

The [native view](native/ScreenSaver.m) handles timing and multiple displays. The [scene entry point](src/scene.ts) drives the [simulation](src/simulation.ts) and [renderer](src/renderer.ts). The creatures of all seven galaxies live in [src/beings](src/beings).

## License and attribution

Required Notice: Copyright (c) 2026 Karas (https://karas.studio)

The source is available under the [PolyForm Noncommercial License 1.0.0](LICENSE). You’re welcome to use it personally, study it, and adapt or share it for noncommercial purposes. For commercial use, contact [Karas](https://karas.studio) in advance for a separate license.

When distributing all or part of this project, including modified versions, give recipients the `Required Notice:` line from [NOTICE](NOTICE) and the full license text or [a link to it](https://polyformproject.org/licenses/noncommercial/1.0.0). The license text governs and applies only to this project. Other works on karas.studio are excluded. Third-party components retain their own licenses.
