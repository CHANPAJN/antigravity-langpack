<div align="center">

# antigravity-langpack

Нативный текстовый языковой пакет и русификатор для **Google Antigravity (Stable и Insiders)**, **Antigravity IDE** и **официального расширения VS Code (`Google.google-antigravity`)**.  
Один лёгкий фоновый демон синхронизирует официальный языковой пакет оболочки IDE и переводит встроенную **боковую панель Agent, настройки Antigravity Settings, описания слэш-команд, панель Swarm и инлайн-кнопки** — без модификации app.asar, с сохранением подписи macOS · 15 офлайн-локалей по 2 893 строки.

<p>
  <a href="../README.md">English</a> ·
  <a href="./README.zh-CN.md">简体中文</a> ·
  <a href="./README.zh-TW.md">繁體中文</a> ·
  <a href="./README.ja.md">日本語</a> ·
  <a href="./README.ko.md">한국어</a> ·
  <b>Русский</b>
</p>

<p>
  <img src="./assets/badge-antigravity.svg" alt="Antigravity 2.35+ · IDE · VS Code" />
  <img src="./assets/badge-vscode.svg" alt="Поддержка расширения VS Code" />
  <a href="../LICENSE"><img src="https://img.shields.io/badge/License-GPL--3.0-blue?style=flat-square" alt="GPL-3.0 License" /></a>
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

- **Событийное подключение CDP**: одно постоянное локальное соединение `127.0.0.1` (`~0.0%` CPU в простое), нулевое вмешательство в `app.asar` и системные каталоги.
- **Изоляция DOM и `WeakMap`**: редактор кода Monaco, терминал и сообщения чата не затрагиваются; переключение языка выполняется в памяти без перезапуска IDE.
- **Строгий Opt-In**: сбор непереведённых фраз, фоновый ИИ-перевод и синхронизация правил ИИ по умолчанию отключены (`false`).

## Сопутствующие лёгкие утилиты (опционально и независимо)

Официальный клиент часто обновляется и постепенно получает встроенные функции (ветвление диалогов, панель шагов). Физическое разделение локализации UI и мониторинга избавляет от перехвата сетевых запросов и доступа к учётным данным — обновления клиента не вызывают белый экран и не ломают телеметрию:

| Проект | Назначение и границы |
| :--- | :--- |
| **[antigravity-hud](https://github.com/CHANPAJN/antigravity-hud)** | Нативная плавающая капсула для панели задач и окон Windows (`~236 КБ`, сборка штатным `csc.exe`). Даже не подключается к CDP-порту — офлайн читает локальные логи (контекст %, кэш, 7-дневный учёт токенов, слэш-команды) и не ломается при любых обновлениях клиента. |
| **[chrome-live-for-antigravity](https://github.com/CHANPAJN/chrome-live-for-antigravity)** | Мост без зависимостей для авторизованного Chrome (MV3) и MCP-плагин живого предпросмотра за `0` токенов. |

## Динамика установок

<p align="center">
  <img src="./assets/clone-history.svg" width="880" alt="Динамика уникальных Git-клонирований" />
</p>

## Лицензия

Распространяется на условиях [GNU General Public License v3.0 (GPL-3.0)](../LICENSE).
