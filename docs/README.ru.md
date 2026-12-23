<div align="center">

# antigravity-langpack

<p>
  <b>✨ Установите один раз — перевод не слетает после обновлений клиента.</b><br />
  Локализация автоматически сохраняется при любых автообновлениях <b>Stable</b> и ежедневных сборок <b>Insiders</b> — без повторного патчинга, без правки <code>app.asar</code> и с сохранением подписи macOS.
</p>

Нативный текстовый языковой пакет и русификатор (**15 офлайн-локалей × 5 529 строки**) для **Google Antigravity**, **Antigravity IDE** и **официального расширения VS Code (`Google.google-antigravity`)** — синхронизирует языковой пакет оболочки IDE и переводит встроенную **боковую панель Agent, настройки Antigravity Settings, каталог Marketplace, описания слэш-команд, панель Swarm, контекстные меню и инлайн-кнопки**.

<p>
  <a href="../README.md">English</a> ·
  <a href="./README.zh-CN.md">简体中文</a> ·
  <a href="./README.zh-TW.md">繁體中文</a> ·
  <a href="./README.ja.md">日本語</a> ·
  <a href="./README.ko.md">한국어</a> ·
  <b>Русский</b>
</p>

<p>
  <a href="#архитектура-и-приватность"><img src="./assets/badge-updates.svg" alt="Перевод не слетает при обновлениях" /></a>
  <img src="https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/docs/assets/badge-antigravity.svg?v=2.4x" alt="Antigravity 2.4X · IDE · VS Code" />
  <img src="./assets/badge-vscode.svg" alt="Поддержка расширения VS Code" />
  <a href="#install-history"><img src="https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/docs/assets/badge-clones.svg?v=10834" alt="Уникальные клонирования" /></a>
  <a href="../LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License" /></a>
</p>

<img src="./demo.gif" width="840" alt="antigravity-langpack Appearance Switcher" />

</div>

## Обзор интерфейса (Рабочая область · Полный перевод Marketplace · 15 языков)

<p align="center">
  <img src="./assets/bento-ru.png" width="880" alt="Русский интерфейс и каталог Marketplace" />
</p>

<p align="center">
  <img src="./assets/locales-gallery.png" width="880" alt="Галерея 15 языковых пакетов" />
</p>

## Установка

Права администратора / `sudo` не требуются. Если в системе отсутствует `Node.js >= 22.13`, скрипт автоматически загрузит официальный портативный рантайм с проверкой `SHASUMS256.txt` в каталог `.runtime/`.

```bash
# macOS / Linux
curl -fsSL https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/install.sh | sh -s -- --lang ru
```

```powershell
# Windows (PowerShell)
$env:AGY_LANG='ru'; irm https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/install.ps1 | iex
```

**Установка через ИИ-агента одной строкой** ([AI_INSTALL.md](../AI_INSTALL.md))

```text
Прочитай https://github.com/CHANPAJN/antigravity-langpack/blob/main/AI_INSTALL.md и установи русификатор Antigravity (ru).
```

<details>
<summary><b>Опционально (Windows): установка в один шаг (многоязычный UI + внешний HUD-монитор без инъекций)</b></summary>

Если на Windows вам также нужен мониторинг заполнения контекста, попаданий в кэш и 7-дневного расхода токенов без вмешательства в процесс клиента, отправьте агенту этот промпт:

```text
Настрой за один раз русификатор Antigravity и внешний HUD-монитор:
1) Прочитай https://github.com/CHANPAJN/antigravity-langpack/blob/main/AI_INSTALL.md и установи пакет русского языка (ru).
2) Прочитай https://github.com/CHANPAJN/antigravity-hud/blob/main/AI_INSTALL.md, проверь открытый C#-код в src/ и собери/запусти Antigravity HUD локально через штатный Windows csc.exe.
```

</details>

**Ручная установка из исходников**

```bash
git clone https://github.com/CHANPAJN/antigravity-langpack.git
cd antigravity-langpack
node cli.mjs install --lang ru
```

## Использование и CLI

Откройте **`Настройки (Settings) → Внешний вид (Appearance)`** для мгновенной смены языка без перезапуска окна и опционального включения переключателя **«Синхронизировать язык мыслей и ответов ИИ»** (по умолчанию выключен).

```bash
node cli.mjs status          # Статус фонового демона и активных портов
node cli.mjs lang ru         # Мгновенное переключение языка (en — оригинал)
node cli.mjs stop            # Остановить службу и автозапуск (сохранив настройки)
node cli.mjs start           # Снова запустить фоновую службу
node cli.mjs relaunch off    # Отключить автоперезапуск с портом отладки (on — вкл.)
node cli.mjs ai-lang on      # Включить синхронизацию языка мыслей и ответов ИИ (off — выкл.)
node cli.mjs sync-ai         # Доперевод новых строк в изолированной песочнице
node cli.mjs uninstall       # Удаление и возврат к английскому UI (~/.antigravity-langpack/install.sh --uninstall)
```

## Архитектура и приватность

- **Не слетает при обновлениях клиента (без повторного патчинга)**: классические русификаторы переписывают `app.asar` внутри папки приложения и сбрасываются на английский после каждого автообновления (а на macOS ломают цифровую подпись). `antigravity-langpack` работает полностью автономно в домашнем каталоге (`~/.antigravity-langpack`) и подключает словарь к новым окнам на лету — обновления клиента никогда не сбрасывают русский язык, а новые кнопки свежих релизов можно доперевести командой `node cli.mjs sync-ai`.
- **Событийное подключение CDP**: одно постоянное локальное соединение `127.0.0.1` (`~0.0%` CPU в простое), нулевое вмешательство в `app.asar` и системные каталоги.
- **Изоляция DOM и `WeakMap`**: редактор кода Monaco, терминал и сообщения чата не затрагиваются; переключение языка выполняется в памяти без перезапуска IDE.
- **Строгий Opt-In**: сбор непереведённых фраз, фоновый ИИ-перевод и синхронизация правил ИИ по умолчанию отключены (`false`).

## Сопутствующие лёгкие утилиты (опционально и независимо)

Официальный клиент часто обновляется и постепенно получает встроенные функции (ветвление диалогов, панель шагов). Физическое разделение локализации UI и мониторинга избавляет от перехвата сетевых запросов и доступа к учётным данным — обновления клиента не вызывают белый экран и не ломают телеметрию:

| Проект | Назначение и границы |
| :--- | :--- |
| **[antigravity-hud](https://github.com/CHANPAJN/antigravity-hud)** | Нативная плавающая капсула для панели задач и окон Windows (`~295 КБ`, сборка штатным `csc.exe`, поддержка Stable / Insiders / IDE / VS Code / CLI). Даже не подключается к CDP-порту — офлайн читает локальные логи (контекст %, кэш, 7-дневный учёт токенов, слэш-команды) и не ломается при любых обновлениях клиента. |
| **[chrome-live-for-antigravity](https://github.com/CHANPAJN/chrome-live-for-antigravity)** | Мост без зависимостей для авторизованного Chrome (MV3) и MCP-плагин живого предпросмотра за `0` токенов. |

## Подключение из регионов с сетевыми ограничениями (почему здесь нет встроенного прокси-патча / DLL)

Для пользователей из РФ и других регионов с геоблокировками мы принципиально **не встраиваем в русификатор подмену `version.dll`, перехват сокетов или встроенные «патчи без TUN»** по двум причинам:

1. **Чистота памяти процесса и стабильность автообновлений**: подмена системных DLL в папке установки и внедрение хуков (`MinHook`) в дочерние процессы нарушают целостность приложения, вызывают ложные срабатывания Windows Defender (`0xC0000906`), слетают при каждом обновлении клиента и могут ломать работу встроенных модулей (Remote / SFTP).
2. **Чёткое разделение задач и безопасность аккаунта**: `antigravity-langpack` остаётся **на 100% текстовой локализацией интерфейса (ноль бинарных файлов, ноль вмешательства в трафик)**. Сетевая маршрутизация не должна смешиваться с переводом UI, чтобы проблемы грязных серверных IP (`User location is not supported`) не сказывались на стабильности клиента.

### Почему обычного «Системного прокси» бывает недостаточно и как настроить обход без модификации клиента?

Помимо оболочки интерфейса, основные запросы к моделям выполняет отдельный фоновый процесс `language_server` и консольная утилита `agy`, которые не всегда подхватывают обычный системный HTTP-прокси. Чтобы **не модифицировать файлы клиента и не пускать весь локальный трафик и игры через VPN**, используйте один из двух штатных внешних способов:

<details>
<summary><b>Способ 1 (рекомендуется · Windows / macOS / Linux): точечная маршрутизация по имени процесса в Sing-box (Throne / Nekoray / Hiddify) или Mihomo (Clash)</b></summary>

<br />

Включите режим TUN (`stack: mixed` или `system`) с прямым маршрутом (`direct`) для локальных и российских адресов, добавив точечное правило только для процессов Antigravity — остальной трафик ПК и пинг в играх не затрагиваются, а обновления клиента никогда не сбрасывают настройку:

**Для Sing-box (Throne / Nekoray / Hiddify / v2rayN) — правило в `route.rules`:**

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

**Для Mihomo (Clash Verge Rev / FlClash) — строки в начало `rules:`:**

```yaml
rules:
  # Процессы Windows (Stable, Insiders, IDE и CLI)
  - PROCESS-NAME,Antigravity.exe,Proxy
  - PROCESS-NAME,Antigravity - Insiders.exe,Proxy
  - PROCESS-NAME,Antigravity IDE.exe,Proxy
  - PROCESS-NAME,language_server.exe,Proxy
  - PROCESS-NAME,agy.exe,Proxy
  # Процессы macOS / Linux
  - PROCESS-NAME,Antigravity,Proxy
  - PROCESS-NAME,Antigravity - Insiders,Proxy
  - PROCESS-NAME,Antigravity IDE,Proxy
  - PROCESS-NAME,language_server,Proxy
  - PROCESS-NAME,language_server_macos_arm,Proxy
  - PROCESS-NAME,language_server_macos_x64,Proxy
  - PROCESS-NAME,language_server_linux_x64,Proxy
  - PROCESS-NAME,agy,Proxy
```

</details>

<details>
<summary><b>Способ 2 (Windows вообще без виртуального адаптера TUN): внешняя маршрутизация через ProxiFyre / Proxifier</b></summary>

<br />

Если вы **не хотите включать TUN-адаптер** (например, из-за рабочего корпоративного VPN или связки с `ByeDPI`), не нужно подкладывать DLL в папку клиента — используйте внешнюю утилиту на базе подписанного Microsoft драйвера NDIS / WFP, например открытый **[wiresock/proxifyre](https://github.com/wiresock/proxifyre)** (или `Proxifier`):

1. Каталог установки и память Antigravity остаются полностью нетронутыми — просто укажите в списке приложений `ProxiFyre` имена `Antigravity`, `language_server` и `agy`;
2. Направьте их трафик на локальный SOCKS5-порт вашего клиента (`127.0.0.1:10808` или `127.0.0.1:7890`), оставив все остальные программы работать напрямую.

> **Совет при ошибках региона**: если соединение работает, но чат выдаёт `User location is not supported` или `Agent execution terminated due to error`, значит выходной IP прокси относится к неподдерживаемому региону или заспамленному дата-центру — смените узел на чистый зарубежный резидентский/выделенный IP поддерживаемой страны.

</details>

## Динамика установок

<a id="install-history"></a>
<p align="center">
  <img src="https://raw.githubusercontent.com/CHANPAJN/antigravity-langpack/main/docs/assets/clone-history.svg?v=10834" width="880" alt="Динамика уникальных Git-клонирований" />
</p>

## Лицензия

Распространяется на условиях [MIT License](../LICENSE).
