<div align="center">

# antigravity-langpack

<p>
  <b>✨ 一次安装，客户端版本更新永不掉翻译。</b><br />
  无论是正式版升级还是高频日更的 <b>Insiders</b> 自动更新，界面汉化始终自动生效——无需每次更新后重打补丁，不改 <code>app.asar</code>，完整保留 macOS 官方公证签名。
</p>

覆盖 **Google Antigravity（Stable &amp; Insiders）**、**Antigravity IDE** 与 **VS Code 官方插件版（`Google.google-antigravity`）** 的纯文本原生多语言包（**内置 15 套离线词库 × 3,003 条**），自动同步 IDE 外壳语言包，并将官方语言包覆盖不到的**右侧 Agent 面板、Antigravity Settings 专属设置页、插件市场、斜杠命令与内置技能说明、Swarm 协作看板、系统通知卡片、上下文菜单与行内按钮**实时本地化。

<p>
  <a href="../README.md">English</a> ·
  <b>简体中文</b> ·
  <a href="./README.zh-TW.md">繁體中文</a> ·
  <a href="./README.ja.md">日本語</a> ·
  <a href="./README.ko.md">한국어</a> ·
  <a href="./README.ru.md">Русский</a>
</p>

<p>
  <a href="#架构与透明边界"><img src="./assets/badge-updates.svg" alt="客户端升级永不掉翻译" /></a>
  <img src="https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/docs/assets/badge-antigravity.svg?v=2.3x" alt="兼容 Antigravity 2.3X、IDE 与 VS Code" />
  <img src="./assets/badge-vscode.svg" alt="支持 VS Code 官方插件版" />
  <a href="#install-history"><img src="https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/docs/assets/badge-clones.svg?v=5513" alt="累计独立克隆" /></a>
  <a href="../LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License" /></a>
  <a href="https://linux.do"><img src="https://img.shields.io/badge/Community-LINUX%20DO-1C1C1E?style=flat-square&logo=linux&logoColor=34D399" alt="LINUX DO" /></a>
</p>

<img src="./demo.gif" width="840" alt="antigravity-langpack Appearance Switcher" />

</div>

## 界面实景（主工作台 · 插件市场全量汉化 · 15 国词库）

<p align="center">
  <img src="./assets/bento-zh-CN.png" width="880" alt="主工作台、插件市场全量汉化与外观原生控件" />
</p>

<p align="center">
  <img src="./assets/locales-gallery.png" width="880" alt="15 套本地离线词库预览" />
</p>

## 安装

无需管理员或 `sudo` 权限。若本机未安装 `Node.js >= 22.13`，安装脚本会自动拉取经官方 `SHASUMS256.txt` 校验的独立便携运行时至私有 `.runtime/` 目录。

**macOS / Linux**

```bash
curl -fsSL https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/install.sh | sh
```

**Windows (PowerShell)**

```powershell
irm https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/install.ps1 | iex
```

**AI 对话一键配置**（粘贴至 Antigravity / Claude Code / Cursor，详见 [AI_INSTALL.md](../AI_INSTALL.md)）

```text
请阅读 https://github.com/CHANPAJN/antigravity-langpack/blob/main/AI_INSTALL.md 并帮我安装激活 Antigravity 简体中文语言包（zh-CN）。
```

<details>
<summary><b>可选：Windows 懒人一步配齐（多语种界面 + 进程外零注入 HUD 监控）</b></summary>

如果你在 Windows 上还需要实时查看上下文占比、缓存命中率与 7 日 Token 账本，可复制以下组合口令让智能体一并从源码编译启用外置悬浮窗：

```text
请帮我一步配齐 Antigravity 界面语言包与外置监控悬浮窗：
1) 按 https://github.com/CHANPAJN/antigravity-langpack/blob/main/AI_INSTALL.md 安装简体中文语言包（zh-CN，或保留英文技术词版 zh-SG）；
2) 按 https://github.com/CHANPAJN/antigravity-hud/blob/main/AI_INSTALL.md 快速审阅 src/ 下的明文 C# 源码，再用 Windows 自带 csc.exe 本地编译启动 Antigravity HUD。
```

</details>

**源码克隆安装**

```bash
git clone https://github.com/CHANPAJN/antigravity-langpack.git
cd antigravity-langpack
node cli.mjs install                # 默认 zh-CN，可传 --lang zh-SG / zh-TW / ja / ko / ru
node cli.mjs install --mac-launcher # 可选：macOS 生成纯脚本 Dock 启动器
```

## 使用与命令

安装后打开 **`设置 → 外观`** 即可使用两项原生控件：

- **界面语言**：免重启即时切换 15 套本地词库与原版 `English (Default)`。
- **同步 AI 思考与回复语言**：默认关闭（`false`）；按需开启后自动让智能体的内部思考链、步骤摘要与回复跟随当前界面语言。

```bash
node cli.mjs status          # 查看守护进程、当前语种与连接端口
node cli.mjs lang            # 列出全部 15 套词库及词条数
node cli.mjs lang zh-SG      # 命令行即时切换语种（如保留英文技术词版 zh-SG 或 en）
node cli.mjs stop            # 暂停后台服务并关闭开机自启（保留词库配置，立即还原当前窗口）
node cli.mjs start           # 重新启动后台服务与自启
node cli.mjs relaunch off    # 关闭冷启动二次补参重开（传 on 重新开启）
node cli.mjs ai-lang on      # 开启 AI 思考与回复语言同步（传 off 关闭）
node cli.mjs sync-ai         # 按需在只读沙箱内扫描并增量翻译新版新增按钮
node cli.mjs check           # 校验仓库零二进制文件与全部脚本/JSON 语法
node cli.mjs uninstall       # 彻底卸载服务、清理快捷方式参数并立即恢复原版英文界面
```

**随时停止或彻底卸载（一键脚本安装用户）**

通过一键命令安装时默认位于 `~/.antigravity-langpack`（即使本机未装全局 `node` 也会自动复用内置 `.runtime` 离线执行）：

```bash
# macOS / Linux（纯本地离线秒停）
~/.antigravity-langpack/install.sh --stop              # 仅停止服务（保留配置）
~/.antigravity-langpack/install.sh --uninstall --purge # 彻底卸载并删除目录
```

```powershell
# Windows PowerShell（纯本地离线秒停）
& "$HOME\.antigravity-langpack\install.ps1" -Stop
& "$HOME\.antigravity-langpack\install.ps1" -Uninstall -Purge
```

> **提示：终端敲 `agy` 或用启动器打开时会启动两次？** 直接裸敲 `agy` 未携带 `--remote-debugging-port=0`，后台 `autoRelaunchCdp` 会温和关闭首次空窗并补上参数重开一次。若希望一次直开：可给终端配置 `alias agy='agy --remote-debugging-port=0'`（macOS 桌面端可加 `--mac-launcher`），或直接运行 `~/.antigravity-langpack/install.sh --relaunch-off`（`node cli.mjs relaunch off`）关闭自动重开。

## 架构与透明边界

- **客户端任意升级永不掉翻译（免重复打补丁）**：传统汉化补丁直接拆改安装目录内的 `app.asar`，官方每次自动更新都会把补丁覆盖清空打回英文（macOS 还会破坏签名触发“应用已损坏”拦截）。本项目完全独立驻留于用户目录（`~/.antigravity-langpack`），随窗口打开自动挂载词库，客户端覆盖升级对其零影响；遇到新版上游新增词条还可随时运行 `node cli.mjs sync-ai` 增量补齐。
- **四端按需同频接管（Stable + Insiders + IDE + VS Code 插件版）**：零额外后台进程，装一次同时覆盖桌面端、`Antigravity IDE` 以及安装了 `Google.google-antigravity` 扩展的原版 VS Code（未安装该扩展的普通 VS Code 保持零触碰），在任一端 `设置 → 外观` 切换语言即可同步生效。
- **无侵入事件流挂载**：守护进程仅通过 `127.0.0.1` 建立单条持久化 CDP WebSocket（监听 `Page.frameNavigated`、`Target.targetCreated` 与 `Runtime.bindingCalled`，空闲 CPU 约 `0.0%`），不触碰客户端安装目录与 `app.asar`。
- **DOM 隔离、按需上下文菜单与 `WeakMap` 还原**：严格跳过 Monaco 代码编辑器、左侧文件树、顶部代码标签页、用户自定义目录/分组/分支名、集成终端、代码块与插件原生文档，同时精准覆盖系统通知气泡与瞬时触发的上下文菜单（待机与流式输出零额外开销）；通过 `WeakMap` 保存原始文本节点，切换语言或切回英文时内存级直接还原。
- **冷启动端口补参（`autoRelaunchCdp: true`）**：Windows 自动为桌面与任务栏快捷方式补齐调试端口参数；若从 `antigravity-ide://` 协议链接或自定义代理脚本裸启动未带调试口，仅在进程刚启动 `<15s` 且无近期对话写入时自动继承原代理变量与启动参数、发送温和关闭请求（`CloseMainWindow` / `SIGTERM`，绝不使用 `-Force` 或 `SIGKILL` 强杀）并带参重开一次，可在 `dict/config.json` 中设为 `false` 关闭。
- **本地自定义词条覆盖与术语豁免（`dict/custom.json`）**：支持在本地放置可选的 `dict/custom.json`（或按语种放置 `dict/custom.<locale>.json`）热覆盖任意内置译文，或将指定英文术语设为空字符串 `""` / 原词豁免不翻译，保存后自动热加载生效，无需重启窗口。
- **默认零采集与零越界配置**：`collectUntranslated`、`autoSyncAi`、`syncAiOutputLang` 默认全部为 `false`，默认安装不修改 `~/.gemini/config/` 下的任何规则或技能文件。

## 配套轻量工具（按需独立选装）

官方客户端迭代频繁，且正逐步补齐原生对话分叉与步骤面板。我们将语言层与监控层物理拆开——不挂请求拦截、不碰账号凭据、客户端升级不白屏失效：

| 独立工具 | 定位与边界说明 |
| :--- | :--- |
| **[antigravity-hud](https://github.com/CHANPAJN/antigravity-hud)** | Windows 原生约 `295KB` 任务栏/窗口磁吸悬浮胶囊（系统自带 `csc.exe` 本地编译，全兼容 Stable / Insiders / IDE / VS Code 插件版 / CLI）。连 CDP 调试口都不碰，纯离线只读日志看上下文占比、缓存命中率、7 日账本与斜杠指令。 |
| **[chrome-live-for-antigravity](https://github.com/CHANPAJN/chrome-live-for-antigravity)** | 零依赖原版 Chrome 登录态桥接与 `0-Token` 实时画面 MCP 插件。 |

## 网络连接与免全局接管分流指南（为什么不内置代理补丁？）

针对网络受限地区常见的问题，本项目**不会内置任何 `version.dll` 劫持或进程内免 TUN 强制代理补丁**，原因有两点：

1. **保护客户端内存完整与更新稳定**：往官方安装目录放入同名系统 DLL 并用 `MinHook` 篡改进程网络函数、注入子进程，不仅容易触发 Windows Defender 等安全软件按注入行为拦截（如 `0xC0000906`），在每次官方自动更新后被清空失效，还容易与 Remote / SFTP 等子进程发生冲突。
2. **职责边界清晰，不替劣质节点背锅**：`antigravity-langpack` 始终只做 **100% 纯明文词库替换（零二进制文件、零网络请求触碰）**，避免将第三方代理节点异常（如机房共享 IP 触发 `User location is not supported` 或账号风控）与界面汉化混为一谈。

### 为什么只开普通「系统代理」有时连不上？

Antigravity 除前端界面外，核心对话与推理连接由独立的后端进程（`language_server`）及命令行（`agy`）直接发起，部分请求默认不走系统的常规 HTTP 代理开关。**无需向客户端注入任何补丁，也无需将整机国内流量和游戏都拖进代理**，推荐以下两种 **0 修改客户端** 的配置方式：

<details>
<summary><b>方式一（推荐 · Win / macOS / Linux 通用）：在 Clash (Mihomo) / Sing-box 中按进程名精准分流</b></summary>

<br />

在 Clash Verge Rev、FlClash、v2rayN 或 Sing-box 中开启轻量虚拟网卡（TUN，推荐 `stack: mixed` 或 `system`）并开启绕过大陆/私有网段，同时在规则顶部将 Antigravity 相关进程精准指向支持地区的干净节点，其余本地软件与游戏保持 `DIRECT` 直连（零延迟损耗，客户端任意升级永不失效）：

**Clash / Mihomo 规则片段（添加到 `rules:` 顶部，将 `Proxy` 替换为你的节点组名称）：**

```yaml
rules:
  # Windows 客户端与后端进程（覆盖正式版、Insiders、IDE 与 CLI）
  - PROCESS-NAME,Antigravity.exe,Proxy
  - PROCESS-NAME,Antigravity - Insiders.exe,Proxy
  - PROCESS-NAME,Antigravity IDE.exe,Proxy
  - PROCESS-NAME,language_server.exe,Proxy
  - PROCESS-NAME,agy.exe,Proxy
  # macOS / Linux 进程名
  - PROCESS-NAME,Antigravity,Proxy
  - PROCESS-NAME,Antigravity - Insiders,Proxy
  - PROCESS-NAME,Antigravity IDE,Proxy
  - PROCESS-NAME,language_server,Proxy
  - PROCESS-NAME,language_server_macos_arm,Proxy
  - PROCESS-NAME,language_server_macos_x64,Proxy
  - PROCESS-NAME,language_server_linux_x64,Proxy
  - PROCESS-NAME,agy,Proxy
```

**Sing-box / v2rayN 路由规则片段（`route.rules`）：**

```json
{
  "process_name": [
    "Antigravity.exe",
    "Antigravity - Insiders.exe",
    "Antigravity IDE.exe",
    "language_server.exe",
    "agy.exe",
    "Antigravity",
    "Antigravity - Insiders",
    "Antigravity IDE",
    "language_server",
    "language_server_macos_arm",
    "language_server_macos_x64",
    "language_server_linux_x64",
    "agy"
  ],
  "outbound": "proxy"
}
```

</details>

<details>
<summary><b>方式二（Windows 完全不开 TUN 虚拟网卡）：使用进程外驱动级分流工具（ProxiFyre / Proxifier）</b></summary>

<br />

如果因公司内网 VPN 冲突等原因**完全不便开启 TUN 虚拟网卡**，同样不需要往安装目录塞劫持 DLL，可改用站在客户端进程外部、基于微软 WHQL 签名网络驱动（NDIS / WFP）按进程名转发 SOCKS5 的成熟工具（如开源的 [wiresock/proxifyre](https://github.com/wiresock/proxifyre) 或 `Proxifier`）：

1. 保持官方客户端安装目录原封不动，仅在分流工具中匹配进程名：`Antigravity`、`language_server`、`agy`；
2. 将上述进程的流量转发至本机代理软件监听的本地 SOCKS5 端口（如 `127.0.0.1:7890` 或 `10808`），其余所有系统进程保持默认不接管。

> **排查提示**：若连接已通但对话提示 `User location is not supported` 或 `Agent execution terminated due to error`，通常是因为当前代理出口属于不受支持的地区或被标记的数据中心共享 IP，切换为受支持地区的干净独享/家宽出口即可恢复。

</details>

## 预置词库（15 套 × 3,003 条，覆盖设置全子项、斜杠命令与内置技能说明、插件市场与 Swarm 看板）

`zh-CN` 简体中文 · `zh-SG` 简体中文（英文术语） · `zh-TW` 繁體中文 · `ja` 日本語 · `ko` 한국어 · `ru` Русский · `vi` Tiếng Việt · `hi` हिन्दी · `id` Bahasa Indonesia · `th` ภาษาไทย · `es` Español · `fr` Français · `de` Deutsch · `pt` Português · `it` Italiano

## 独立克隆增长趋势

<a id="install-history"></a>
<p align="center">
  <img src="https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/docs/assets/clone-history.svg?v=5513" width="880" alt="累计独立克隆增长趋势图" />
</p>

## 许可协议

基于 [MIT License](../LICENSE) 开源发布。感谢 [LINUX DO](https://linux.do) 社区的交流与反馈支持。
