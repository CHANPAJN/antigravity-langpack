<div align="center">

# antigravity-langpack

<p>
  <b>✨ 一次安裝，用戶端版本更新永不掉翻譯。</b><br />
  無論是正式版升級或頻繁自動更新的 <b>Insiders</b>，中文化介面皆自動持續生效——無須每次更新後重新修補，免改 <code>app.asar</code>，完整保留 macOS 官方公證簽章。
</p>

涵蓋 **Google Antigravity（Stable &amp; Insiders）**、**Antigravity IDE** 與 **VS Code 官方擴充套件版（`Google.google-antigravity`）** 的純文字原生多語系介面包（**內建 15 套離線詞庫 × 5,529 條**），自動同步 IDE 外殼語言包，並將官方語言包未涵蓋的**右側 Agent 面板、Antigravity Settings 專屬設定頁、外掛市集、斜線指令說明、Swarm 協作看板與行內按鈕**即時在地化。

<p>
  <a href="../README.md">English</a> ·
  <a href="./README.zh-CN.md">简体中文</a> ·
  <b>繁體中文</b> ·
  <a href="./README.ja.md">日本語</a> ·
  <a href="./README.ko.md">한국어</a> ·
  <a href="./README.ru.md">Русский</a>
</p>

<p>
  <a href="#架構與隱私邊界"><img src="./assets/badge-updates.svg" alt="用戶端升級永不掉翻譯" /></a>
  <img src="https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/docs/assets/badge-antigravity.svg?v=2.4x" alt="相容 Antigravity 2.4X、IDE 與 VS Code" />
  <img src="./assets/badge-vscode.svg" alt="支援 VS Code 官方擴充套件版" />
  <a href="#install-history"><img src="https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/docs/assets/badge-clones.svg?v=10834" alt="累計獨立複製" /></a>
  <a href="../LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License" /></a>
</p>

<img src="./demo.gif" width="840" alt="antigravity-langpack Appearance Switcher" />

</div>

## 介面預覽（工作區 · 外掛市集完整中文化 · 15 國詞庫）

<p align="center">
  <img src="./assets/bento-zh-TW.png" width="880" alt="主工作區、外掛市集與外觀控制項預覽" />
</p>

<p align="center">
  <img src="./assets/locales-gallery.png" width="880" alt="15 套離線詞庫預覽" />
</p>

## 安裝

無須管理員或 `sudo` 權限。若本機未安裝 `Node.js >= 22.13`，安裝腳本會自動下載經官方 `SHASUMS256.txt` 驗證之獨立執行環境至私有 `.runtime/` 目錄。

```bash
# macOS / Linux
curl -fsSL https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/install.sh | sh -s -- --lang zh-TW
```

```powershell
# Windows (PowerShell)
$env:AGY_LANG='zh-TW'; irm https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/install.ps1 | iex
```

**AI 對話一鍵安裝**（貼入 Antigravity / Claude Code / Cursor，詳見 [AI_INSTALL.md](../AI_INSTALL.md)）

```text
請閱讀 https://github.com/CHANPAJN/antigravity-langpack/blob/main/AI_INSTALL.md 並幫我安裝啟用 Antigravity 繁體中文語言包（zh-TW）。
```

<details>
<summary><b>選用：Windows 一步配齊（多語系介面 + 處理程序外零注入 HUD 監控）</b></summary>

若你在 Windows 上同時需要即時檢視上下文佔比、快取命中率與 7 日 Token 帳本，可複製以下組合指令交由 Agent 一併從原始碼編譯啟用外置懸浮膠囊：

```text
請幫我一步配齊 Antigravity 繁體中文介面與外置監控懸浮窗：
1) 依 https://github.com/CHANPAJN/antigravity-langpack/blob/main/AI_INSTALL.md 安裝啟用繁體中文語言包（zh-TW）；
2) 依 https://github.com/CHANPAJN/antigravity-hud/blob/main/AI_INSTALL.md 檢閱 src/ 下的明文 C# 原始碼，並以 Windows 內建 csc.exe 本機編譯啟動 Antigravity HUD。
```

</details>

**原始碼安裝**

```bash
git clone https://github.com/CHANPAJN/antigravity-langpack.git
cd antigravity-langpack
node cli.mjs install --lang zh-TW
```

## 使用與指令

開啟 **`設定 (Settings) → 外觀 (Appearance)`** 即可免重啟即時切換 **「介面語言」**，並可按需開啟 **「同步 AI 思考與回覆語言」**（預設關閉）。

```bash
node cli.mjs status          # 檢視背景服務與連線埠狀態
node cli.mjs lang zh-TW      # 即時切換語言（傳入 en 還原英文）
node cli.mjs stop            # 暫停背景服務與開機自啟（保留設定）
node cli.mjs start           # 重新啟動背景服務
node cli.mjs relaunch off    # 關閉冷啟動自動補參重開（on 重新開啟）
node cli.mjs ai-lang on      # 選用：同步 AI 思考與回覆語言（off 關閉）
node cli.mjs sync-ai         # 按需於唯讀沙箱掃描並補齊新版未翻譯字串
node cli.mjs uninstall       # 解除安裝並還原原版英文介面（一鍵安裝可用 ~/.antigravity-langpack/install.sh --uninstall）
```

## 架構與隱私邊界

- **用戶端任意升級永不掉翻譯（免重複修補）**：傳統修補程式直接拆改安裝目錄內的 `app.asar`，每次官方自動更新都會被覆蓋重置回英文（macOS 亦會破壞簽章彈出損毀警告）。本專案完全獨立運作於使用者目錄（`~/.antigravity-langpack`），隨視窗開啟自動掛載詞庫，用戶端升級對其零影響；若上游新版新增少數未收錄按鈕，亦可隨時執行 `node cli.mjs sync-ai` 增量補齊。
- **零修改事件驅動**：透過 `127.0.0.1` 單一持久化 CDP WebSocket 事件驅動（閒置 CPU 約 `0.0%`），不修改 `app.asar` 與安裝目錄。
- **DOM 隔離與無損還原**：嚴格略過程式碼編輯器、終端機與對話內容，以 `WeakMap` 實現免重啟即時切換與還原。
- **預設全關**：`collectUntranslated`、`autoSyncAi`、`syncAiOutputLang` 預設皆為 `false`，不擅自改動 `~/.gemini/config/`；冷啟動除錯埠補參（`autoRelaunchCdp`）僅對剛啟動 `<15s` 且無近期寫入之新處理程序發送溫和關閉請求（絕不使用強制終止）。

## 配套輕量工具（按需獨立選裝）

官方用戶端更新頻繁，且正逐步補齊原生對話分支與步驟面板。將語言層與監控層實體拆開，不掛載請求攔截、不觸碰帳號憑證，用戶端升級不會白畫面或失效：

| 獨立工具 | 定位與設計邊界 |
| :--- | :--- |
| **[antigravity-hud](https://github.com/CHANPAJN/antigravity-hud)** | Windows 原生約 `236KB` 工作列／視窗磁吸懸浮膠囊（內建 `csc.exe` 本機編譯）。連 CDP 除錯埠都不碰，純離線唯讀日誌檢視上下文佔比、快取命中率、7 日帳本與斜線指令，用戶端任意升級皆不失效。 |
| **[chrome-live-for-antigravity](https://github.com/CHANPAJN/chrome-live-for-antigravity)** | 零相依性原版 Chrome 登入態橋接與 `0-Token` 即時畫面預覽 MCP 外掛。 |

## 獨立複製成長趨勢

<a id="install-history"></a>
<p align="center">
  <img src="https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/docs/assets/clone-history.svg?v=10834" width="880" alt="累計獨立複製成長趨勢圖" />
</p>

## 授權條款

採用 [MIT License](../LICENSE) 開源授權條款。
