# Stardust for Mac

[English](../README.md) · [简体中文](README.zh-CN.md) · **日本語** · [한국어](README.ko.md)

Stardust は『flOw』に着想を得て、陳星漢（Jenova Chen）さんへの敬意を込めて作りました。PSP 版の『flOw』で遊んだ楽しい時間は、今も大切な思い出です。

[スクリーンセーバをダウンロード（0.2.0）](https://github.com/karas-0401/Stardust-for-Mac/releases/download/v0.2.0/Stardust-0.2.0.zip) · [リリース履歴](https://github.com/karas-0401/Stardust-for-Mac/releases) · [ブラウザで遊ぶ](https://karas.studio/lab/stardust) · [カバーイラスト](../assets/poster.webp)

<p align="center">
  <img src="../assets/ice.gif" width="32%" alt="氷のように青い星雲で金色の獲物に近づく星屑">
  <img src="../assets/fire.gif" width="32%" alt="燃えるように赤い星雲で向きを変え、光る生き物を追う星屑">
  <img src="../assets/calm.gif" width="32%" alt="静かな星雲で花のような生き物が回転しながら漂う様子">
</p>

**Apple シリコン搭載 Mac · macOS 14 以降 · オフライン動作 · 音声なし · 非商用利用**

## インストール

1. ZIP ファイルをダウンロードして展開し、`Stardust for Mac` フォルダを開きます。アップデートする場合は、先に「システム設定」を終了し、旧版をバックアップしてください。
2. `Stardust.saver` をダブルクリックし、macOS の案内に従ってインストールします。
3. 「システム設定」で「スクリーンセーバ」を検索し、Stardust を選んでプレビューします。

この試用版はローカルでアドホック署名を行っており、Apple の公証を受けていません。macOS によってブロックされた場合は、セキュリティ保護を有効にしたまま、以下の手順でソースからビルドできます。

アンインストールするには、別のスクリーンセーバを選んでから、インストール先の `~/Library/Screen Savers/` または `/Library/Screen Savers/` から `Stardust.saver` を移動します。

## スクリーンセーバの動き

- 起動するたびに、7 つの銀河から 1 つと開始レベルがランダムに選ばれます。ときどきビッグバンから始まりますが、「視差効果を減らす」が有効な場合はこの演出をスキップします。
- 主人公は自分で餌を探し、成長して次の銀河に移ります。餌を食べる瞬間にほんの少し動きを止めますが、周りの星屑は流れ続けます。
- WebGL 2 でリアルタイムに描画します。シミュレーションは毎秒 60 ステップで進み、描画の目標は 30 fps です。ネット接続やログイン、操作は不要です。
- 同じスクリーンセーバプロセスで動く複数の全画面表示は、1 つのシミュレーションを共有し、同じフレームを表示します。16∶9 の映像を中央に配置して画面全体を埋めるため、縦横比が異なると端が切れます。別のプロセスや「システム設定」のプレビューは独立して動作します。
- 複数のディスプレイを使う場合、描画は 1920×1080 から始まります。負荷が高い状態が続くと 1600×900、1280×720 の順に解像度を下げ、負荷が軽くなると段階的に戻します。

## ソースからビルドする

Apple シリコン搭載 Mac、Xcode のツールチェーン、Node.js 24、npm が必要です。

```sh
git clone https://github.com/karas-0401/Stardust-for-Mac.git
cd Stardust-for-Mac
npm ci --ignore-scripts
npm run check
npm run build
```

`out/Stardust.saver` と `out/Stardust-0.2.0.zip` が生成されます。ビルド時にスクリーンセーバが自動でインストールされることはありません。

デスクトップにログインした状態で `npm test` を実行すると、再ビルド後に ZIP 内のプラグインを読み込みます。ローカル署名、ライセンスファイル、画面の更新、複数画面の同期、スリープと復帰のシミュレーション、高負荷時の解像度低下を確認します。スクリーンショットは一時ディレクトリに保存されます。実際のロック画面での動作は別途ご確認ください。

[ネイティブビュー](../native/ScreenSaver.m) が時間管理と複数画面への表示を担当します。[シーンのエントリーポイント](../src/scene.ts) が[シミュレーション](../src/simulation.ts)と[描画](../src/renderer.ts)を制御します。7 つの銀河の生き物は [src/beings](../src/beings) で定義しています。

## ライセンスとクレジット

Required Notice: Copyright (c) 2026 Karas (https://karas.studio)

ソースコードは [PolyForm Noncommercial License 1.0.0](../LICENSE) のもとで公開しています。個人での利用や学習、非商用での改変や共有を歓迎します。商用利用については、事前に [Karas](https://karas.studio) までご連絡のうえ、別途許諾を受けてください。

改変版を含め、本プロジェクトの全部または一部を配布する際は、[NOTICE](../NOTICE) の `Required Notice:` で始まる行と、ライセンス全文または[そのリンク](https://polyformproject.org/licenses/noncommercial/1.0.0)を受取人にお渡しください。具体的な条件はライセンス原文に従います。対象は本プロジェクトのみで、karas.studio のほかの作品は含まれません。第三者のコンポーネントにはそれぞれのライセンスが適用されます。
