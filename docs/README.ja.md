<div align="center">

# antigravity-langpack

<p>
  <b>✨ 一度インストールすれば、アプリ更新後も翻訳は消えません。</b><br />
  <b>Stable</b> はもちろん頻繁に自動アップデートされる <b>Insiders</b> でも再パッチ不要で日本語 UI を自動維持 — <code>app.asar</code> 非改変・macOS 公式署名そのまま。
</p>

**Google Antigravity**、**Antigravity IDE**、および **公式 VS Code 拡張機能（`Google.google-antigravity`）** 向けプレーンテキスト・ネイティブ日本語化＆多言語パック（**全15ロケール × 各 5,529 語収録**）。IDE 外殻の公式言語パック同期と、標準言語パックでは翻訳されない**右側の Agent パネル・Antigravity Settings・Marketplace・スラッシュコマンド説明・Swarm ボード・コンテキストメニュー・インライン操作ボタン**のリアルタイム翻訳を一括処理します。

<p>
  <a href="../README.md">English</a> ·
  <a href="./README.zh-CN.md">简体中文</a> ·
  <a href="./README.zh-TW.md">繁體中文</a> ·
  <b>日本語</b> ·
  <a href="./README.ko.md">한국어</a> ·
  <a href="./README.ru.md">Русский</a>
</p>

<p>
  <a href="#アーキテクチャと透明性"><img src="./assets/badge-updates.svg" alt="アプリ更新後も翻訳を維持" /></a>
  <img src="https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/docs/assets/badge-antigravity.svg?v=2.4x" alt="Antigravity 2.4X · IDE · VS Code" />
  <img src="./assets/badge-vscode.svg" alt="VS Code 公式拡張機能対応" />
  <a href="#install-history"><img src="https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/docs/assets/badge-clones.svg?v=10834" alt="累計ユニーク Clone 数" /></a>
  <a href="../LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License" /></a>
</p>

<img src="./demo.gif" width="840" alt="antigravity-langpack Appearance Switcher" />

</div>

## 画面プレビュー（ワークスペース・Marketplace 完全日本語化・全15言語）

<p align="center">
  <img src="./assets/bento-ja.png" width="880" alt="日本語ワークスペースと Marketplace プレビュー" />
</p>

<p align="center">
  <img src="./assets/locales-gallery.png" width="880" alt="全15ロケール プレビュー" />
</p>

## インストール

管理者権限・`sudo` は不要です。システムに `Node.js >= 22.13` がない場合は、公式 `nodejs.org` から SHA-256 検証済みのポータブル実行環境を `.runtime/` に自動構成します。

```bash
# macOS / Linux
curl -fsSL https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/install.sh | sh -s -- --lang ja
```

```powershell
# Windows (PowerShell)
$env:AGY_LANG='ja'; irm https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/install.ps1 | iex
```

**AI エージェントで1行セットアップ**（Antigravity / Claude Code に貼り付け・詳細 [AI_INSTALL.md](../AI_INSTALL.md)）

```text
https://github.com/CHANPAJN/antigravity-langpack/blob/main/AI_INSTALL.md を読んで、Antigravity を日本語化（ja）してください。
```

<details>
<summary><b>オプション（Windows）：一括セットアップ（多言語 UI + プロセス外・非侵襲 HUD モニター）</b></summary>

Windows 環境でコンテキスト使用率・キャッシュヒット率・7日間トークン台帳もリアルタイム確認したい場合は、以下のプロンプトで外部 HUD も同時にソースからビルドできます：

```text
以下の手順で Antigravity の日本語化と外部 HUD モニターをまとめてセットアップしてください：
1) https://github.com/CHANPAJN/antigravity-langpack/blob/main/AI_INSTALL.md に従い、日本語パック（ja）をインストールして有効化する。
2) https://github.com/CHANPAJN/antigravity-hud/blob/main/AI_INSTALL.md に従い、src/ 配下の平文 C# ソースを確認した上で Windows 標準の csc.exe で Antigravity HUD をローカルビルド・起動する。
```

</details>

**手動クローン**

```bash
git clone https://github.com/CHANPAJN/antigravity-langpack.git
cd antigravity-langpack
node cli.mjs install --lang ja
```

## 使い方・CLI

**`設定 (Settings) → 外観 (Appearance)`** から再起動なしで **「表示言語」** を切り替えられます。直下の **「AI の思考と回答言語を同期」** スイッチ（既定オフ）をオンにすると、思考プロセスや回答言語も自動で同期します。

```bash
node cli.mjs status          # デーモン状態・接続ポートの確認
node cli.mjs lang ja         # 表示言語の即時切り替え（en で英語に復元）
node cli.mjs stop            # 背景サービスと自動起動を一時停止（設定を保持）
node cli.mjs start           # 背景サービスを再開
node cli.mjs relaunch off    # 起動時の自動ポート付与再起動を無効化（on で有効化）
node cli.mjs ai-lang on      # AI 思考・回答言語同期の有効化（off で無効化）
node cli.mjs sync-ai         # 新規追加ラベルのオンデマンド差分翻訳（読み取り専用サンドボックス）
node cli.mjs uninstall       # アンインストールと英語 UI への即時復元（~/.antigravity-langpack/install.sh --uninstall 対応）
```

## アーキテクチャと透明性

- **アプリ自動アップデートでも翻訳が消えない（再パッチ不要）**：`app.asar` を直接書き換える従来のパッチは本体の自動更新ごとに英語へリセットされ、macOS では署名破損エラーの原因にもなります。本ツールはユーザー領域（`~/.antigravity-langpack`）で完全に独立動作し、新しいウィンドウの起動に合わせて辞書を自動適用するため、本体が何度アップデートされてもそのまま日本語環境が続きます（新バージョンで追加された未収録ボタンも `node cli.mjs sync-ai` で差分翻訳可能）。
- **非改変イベント駆動**：`127.0.0.1` の永続 CDP WebSocket（`Page.frameNavigated` / `Runtime.bindingCalled`、待機時 CPU 約 `0.0%`）のみで動作し、本体ファイルを一切書き換えません。
- **DOM 分離と `WeakMap` 復元**：Monaco エディタ・ターミナル・コードブロック・チャット本文には干渉せず、`WeakMap` により再起動なしで即時復元します。
- **オプトイン設計**：未翻訳語収集・自動 AI 翻訳・AI 言語ルール同期はすべてデフォルト `false` です。起動時ポート付与（`autoRelaunchCdp`）は起動直後 15 秒未満の新規プロセスにのみ通常の終了要求（強制終了なし）を行います。

## 関連軽量ツール（任意・個別導入）

公式クライアントは更新頻度が高く、会話の分岐やステップパネルなどのネイティブ機能も順次追加されています。UI 翻訳層と監視層を物理的に分離することで、通信フックや認証情報への干渉を避け、クライアント更新時の白画面や機能停止を防ぎます。

| ツール | 概要と設計境界 |
| :--- | :--- |
| **[antigravity-hud](https://github.com/CHANPAJN/antigravity-hud)** | Windows ネイティブ約 `236KB` のタスクバー／ウィンドウ吸着型フローティングカプセル（標準 `csc.exe` でビルド）。CDP デバッグポートすら使わず、ローカルログのオフライン読み取りのみでコンテキスト使用率・キャッシュヒット率・7日間台帳・スラッシュコマンドを表示し、本体アップデートで壊れません。 |
| **[chrome-live-for-antigravity](https://github.com/CHANPAJN/chrome-live-for-antigravity)** | 依存ゼロでログイン済み Chrome を連携する MV3 ブリッジ＆ `0-Token` ライブプレビュー MCP プラグイン。 |

## 導入・クローン推移

<a id="install-history"></a>
<p align="center">
  <img src="https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/docs/assets/clone-history.svg?v=10834" width="880" alt="累計ユニーク Git クローン推移" />
</p>

## ライセンス

[MIT License](../LICENSE) の下で公開されています。
