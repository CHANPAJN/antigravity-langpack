<div align="center">

# antigravity-langpack

<p>
  <b>✨ Install once — translations never reset when Antigravity updates.</b><br />
  Survives every <b>Stable</b> &amp; daily <b>Insiders</b> auto-update automatically, with zero re-patching, zero <code>app.asar</code> modification, and intact macOS Apple notarization.
</p>

Plain-text native UI localization pack (**15 offline locales × 3,003 entries**) for **Google Antigravity**, **Antigravity IDE**, and the **Google Antigravity VS Code Extension** on macOS, Windows, and Linux — syncing host IDE language packs and live-translating the embedded **Agent side panel, Antigravity Settings, Marketplace, slash-command descriptions, Swarm board, system toasts &amp; context menus**.

<sub>Google Antigravity 2.x 日本語化 · 한글화 / 한국어 패치 · Русификатор · 中文汉化 · 繁體中文化 · Giao diện Tiếng Việt · Español · Français · Deutsch · Português · Italiano</sub>

<p>
  <b>English</b> ·
  <a href="./docs/README.zh-CN.md">简体中文</a> ·
  <a href="./docs/README.zh-TW.md">繁體中文</a> ·
  <a href="./docs/README.ja.md">日本語</a> ·
  <a href="./docs/README.ko.md">한국어</a> ·
  <a href="./docs/README.ru.md">Русский</a>
</p>

<p>
  <a href="#how-it-works--operational-transparency"><img src="./docs/assets/badge-updates.svg" alt="Survives Every App Update Automatically" /></a>
  <img src="https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/docs/assets/badge-antigravity.svg?v=2.3x" alt="Compatible with Antigravity 2.3X, IDE & VS Code" />
  <img src="./docs/assets/badge-vscode.svg" alt="Official VS Code Extension Supported" />
  <a href="#install-history"><img src="https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/docs/assets/badge-clones.svg?v=5513" alt="Unique Git Clones" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License" /></a>
  <a href="https://linux.do"><img src="https://img.shields.io/badge/Community-LINUX%20DO-1C1C1E?style=flat-square&logo=linux&logoColor=34D399" alt="LINUX DO Community" /></a>
</p>

<img src="./docs/demo.gif" width="840" alt="antigravity-langpack Appearance Switcher" />

</div>

## Visual Overview

<p align="center">
  <img src="./docs/assets/bento-zh-CN.png" width="880" alt="Workbench, Full Marketplace Localization & Native Appearance Controls" />
</p>

<p align="center">
  <img src="./docs/assets/locales-gallery.png" width="880" alt="15 Native Offline Locale Packs Preview" />
</p>

## Install

Requires zero admin or `sudo` privileges. If `Node.js >= 22.13` is not found in `PATH`, the installer automatically provisions an official `SHASUMS256.txt`-verified portable runtime inside `.runtime/` while keeping zero binaries in the repository.

**macOS & Linux**

```bash
# Default (zh-CN), or pass --lang ja / ko / ru / zh-TW / vi / es / fr / de / pt / it
curl -fsSL https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/install.sh | sh -s -- --lang ja
```

**Windows (PowerShell)**

```powershell
# Default (zh-CN), or prefix `$env:AGY_LANG='ja'; ` for another language
irm https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/install.ps1 | iex
```

**AI Agent Setup** ([AI_INSTALL.md](./AI_INSTALL.md))

```text
Read https://github.com/CHANPAJN/antigravity-langpack/blob/main/AI_INSTALL.md and install antigravity-langpack for my language (e.g. ja / ko / ru / zh-CN / vi / es / fr / de).
```

<details>
<summary><b>Optional (Windows): One-Step Setup (Multi-Language UI + Out-of-Process Zero-Intrusion HUD Monitor)</b></summary>

If you also want real-time context window %, prompt-cache hit rate, and a 7-day token ledger on Windows without injecting anything into the client:

```text
1) Read https://github.com/CHANPAJN/antigravity-langpack/blob/main/AI_INSTALL.md and install antigravity-langpack for my language (e.g. ja / ko / ru / zh-CN / zh-SG / vi / es / fr / de).
2) Read https://github.com/CHANPAJN/antigravity-hud/blob/main/AI_INSTALL.md, review the plain-text C# source under src/, and compile & launch Antigravity HUD locally using Windows built-in csc.exe.
```

</details>

**Source Checkout**

```bash
git clone https://github.com/CHANPAJN/antigravity-langpack.git
cd antigravity-langpack
node cli.mjs install --lang ja
node cli.mjs install --lang ja --mac-launcher   # Optional: pure-shell macOS Dock launcher
```

## Usage & CLI

Open **`Settings → Appearance`** inside Antigravity to access two native controls:

- **Display Language**: Switch live across all 15 bundled locales and original `English (Default)` without restarting windows.
- **Sync AI Thinking & Reply Language**: Strictly `false` by default; when enabled, syncs a lightweight single-file output rule so agent reasoning, step summaries, and replies match your active UI language.

```bash
node cli.mjs status          # Inspect daemon PID, active locale, and connected ports
node cli.mjs lang            # List all 15 bundled locale packs (3,003 entries each)
node cli.mjs lang ru         # Switch UI locale immediately (`en` restores English)
node cli.mjs stop            # Pause background service & autostart (keeps local config)
node cli.mjs start           # Resume background service & autostart
node cli.mjs relaunch off    # Disable cold-start auto-relaunch (`on` to re-enable)
node cli.mjs ai-lang on      # Opt-in: sync AI thinking & reply language (`off` to disable)
node cli.mjs sync-ai         # On-demand sandboxed translation for newly added upstream strings
node cli.mjs check           # Verify zero binaries and validate all scripts/JSON
node cli.mjs uninstall       # Remove service, autostart & shortcut flags, restoring English UI
```

**Stop or Uninstall Anytime (One-Line Install Users)**

If you installed via `install.sh` or `install.ps1` (stored in `~/.antigravity-langpack`, automatically using the bundled `.runtime` Node if system Node is absent):

```bash
# macOS / Linux (offline, zero network needed)
~/.antigravity-langpack/install.sh --stop              # Pause service only
~/.antigravity-langpack/install.sh --uninstall --purge # Full uninstall & remove folder
```

```powershell
# Windows PowerShell (offline, zero network needed)
& "$HOME\.antigravity-langpack\install.ps1" -Stop
& "$HOME\.antigravity-langpack\install.ps1" -Uninstall -Purge
```

> **Tip — Launching via `agy` CLI or Raycast opens twice?** Bare `agy` launches do not pass `--remote-debugging-port=0`, so `autoRelaunchCdp` gracefully restarts the window once with the debug port. To open in a single launch, either alias `alias agy='agy --remote-debugging-port=0'` (or `--mac-launcher` on macOS), or run `~/.antigravity-langpack/install.sh --relaunch-off` (`node cli.mjs relaunch off`).

## How It Works & Operational Transparency

- **Survives Every Client Update Automatically (Zero Re-Patching)**: Traditional localization patches rewrite `app.asar` inside the app bundle, getting wiped back to English on every upstream auto-update (and breaking macOS code signatures). `antigravity-langpack` lives entirely outside the client directory (`~/.antigravity-langpack`) and attaches dynamically to new windows as they open — client upgrades never reset your language, and newly added upstream buttons can be incrementally translated via `node cli.mjs sync-ai`.
- **Unified Desktop, Antigravity IDE & VS Code Extension Coverage**: A single background daemon attaches to `Stable`, `Insiders`, `Antigravity IDE`, and standard `Visual Studio Code` (activated automatically only when `Google.google-antigravity` is installed in `~/.vscode/extensions`) — syncing matching official host language packs while live-translating the embedded Agent side panel, standalone `Antigravity Settings` frame, `Swarm` board, and inline diff/completion buttons.
- **Event-Driven Local CDP Stream**: Connects over `127.0.0.1` via a single persistent WebSocket (`Page.frameNavigated`, `Target.targetCreated` & `Runtime.bindingCalled`, `~0.0%` idle CPU) plus `fs.watch` on `dict/`. Never touches `/Applications/Antigravity.app`, `Program Files`, or `app.asar`.
- **DOM Isolation, Zero-Idle Context Menus & `WeakMap` Restoration**: Skips Monaco code editors, file explorer trees, open editor tabs, Git branch status, user-named workspaces/groups, integrated terminals, code blocks, and plugin `README` prose while localizing system notification toasts and on-demand context menus (`0%` idle overhead at rest). Original `TextNode` values are tracked in a `WeakMap` for instant in-memory switching and restoration.
- **Cold-Start Debug Port Relay (`autoRelaunchCdp: true`)**: On Windows, `install` appends `--remote-debugging-port=0` to user and taskbar shortcuts. If launched bare (e.g. via `antigravity-ide://` protocol links or custom proxy wrappers), the daemon only intercepts newly started processes (`<15s` old, `<25s` after `--updated`) with no recent conversation writes, preserves inherited proxy variables and custom flags, sends a graceful close (`CloseMainWindow` / `SIGTERM` — never force-kill), and relaunches once with `--remote-debugging-port=0`. Set `"autoRelaunchCdp": false` in `dict/config.json` to disable.
- **Local Custom Term Overrides (`dict/custom.json`)**: Drop an optional `dict/custom.json` (or `dict/custom.<locale>.json`) to hot-override any built-in translation or exempt specific English terms from translation (set `"Term": ""` or `"Term": "Term"`), reloaded automatically without restarting.
- **Strict Opt-In Defaults**: `collectUntranslated`, `autoSyncAi`, and `syncAiOutputLang` are all `false` by default, and `install` does not write to `~/.gemini/config/` unless explicitly requested (`--with-skill` or `--sync-ai-lang`).

## Companion Tools (Optional & Standalone)

Antigravity ships frequent upstream updates and is steadily adding native capabilities (such as conversation branching and step panels). Keeping UI localization physically decoupled from telemetry avoids request hooks, never touches account credentials, and prevents client updates from breaking or blanking your workspace:

| Project | Scope & Design |
| :--- | :--- |
| **[antigravity-hud](https://github.com/CHANPAJN/antigravity-hud)** | Windows native `~295KB` taskbar & window-snapping floating capsule (`csc.exe` local build) across Stable, Insiders, IDE, VS Code extension & CLI. Doesn't even touch CDP debug ports — reads local logs offline for context %, cache hit rate, 7-day ledger & slash commands. |
| **[chrome-live-for-antigravity](https://github.com/CHANPAJN/chrome-live-for-antigravity)** | Zero-dependency signed-in Chrome MV3 bridge & `0-Token` inline live preview MCP plugin. |

## Bundled Locales (15 Packs × 3,003 Entries · Full Marketplace, Slash Commands, Swarm & Settings Coverage)

- **East & South/Southeast Asia**: `zh-CN` (简体中文) · `zh-SG` (简体中文 · English Tech Terms) · `zh-TW` (繁體中文) · `ja` (日本語) · `ko` (한국어) · `vi` (Tiếng Việt) · `th` (ภาษาไทย) · `id` (Bahasa Indonesia) · `hi` (हिन्दी)
- **Europe & Americas**: `ru` (Русский) · `es` (Español) · `fr` (Français) · `de` (Deutsch) · `pt` (Português) · `it` (Italiano)

## Install History

<a id="install-history"></a>
<p align="center">
  <img src="https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/docs/assets/clone-history.svg?v=5513" width="880" alt="Cumulative Unique Git Clone History" />
</p>

## License

Released under the [MIT License](./LICENSE). Community discussion & feedback: [LINUX DO](https://linux.do).
