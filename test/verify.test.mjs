/**
 * test/verify.test.mjs — Automated cross-platform & multi-locale test suite
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { LOCALE_MENU_OPTIONS, SUPPORTED_LOCALES, getLocaleSpec } from '../src/locales.mjs';
import {
  DEFAULT_CONFIG,
  FILES,
  PROJECT_ROOT,
  createPayloadBuilder,
  loadMergedDictionary,
  readJsonFile,
  resolveActiveChannels,
  resolveChannelInfo,
  resolveLocaleFiles,
  writeConfigFile
} from '../src/paths.mjs';
import {
  extractProxyEnvFromText,
  extractWinCommandTail,
  parsePosixElapsedSeconds,
  parsePosixHostProcessRow,
  splitCommandArgs
} from '../src/relaunch.mjs';
import {
  AI_LANG_RULE_FILENAME,
  configureAutostart,
  ensureIdeLanguagePacksRegistry,
  installMacShellLaunchers,
  isDaemonCommandLine,
  isLangpackDaemonCommandLine,
  isLiveDaemonPid,
  parsePosixDaemonPids,
  parseWinTasklistImageName,
  patchVscodeArgvJsonc,
  readDaemonPid,
  removeMacShellLaunchers,
  resolveDefaultPidLockFile,
  startManagedOrDetachedDaemon,
  stopBackgroundDaemon,
  syncAgentLanguageRule
} from '../src/service.mjs';
import { runRepoSelfCheck, saveLearnedTranslations, validateAndFilterTranslations } from '../cli.mjs';

test('Repository contains zero binary files (.exe/.dll/.node) and all scripts/JSON pass syntax check', () => {
  const res = runRepoSelfCheck();
  assert.equal(res.binariesFound, 0);
  assert.ok(res.checkedScripts >= 7);
  assert.ok(res.checkedJson >= 7);
});

test('package.json has zero third-party npm dependencies', () => {
  const pkg = readJsonFile(path.join(PROJECT_ROOT, 'package.json'), {});
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
});

test('Base Simplified Chinese dictionary has clean terminology and zero legacy translationese', () => {
  const { merged } = loadMergedDictionary('zh-CN');
  const entries = Object.entries(merged);
  assert.ok(entries.length >= 1850, `Expected >= 1850 entries, got ${entries.length}`);

  assert.equal(merged['Artifacts'], '生成产物');
  assert.equal(merged['Subagents'], '子智能体');
  assert.equal(merged['Side Question'], '侧边追问');
  assert.equal(merged['Started from the main conversation'], '从主对话发起');
  assert.equal(merged['Reveal in Finder'], '在访达中显示');

  const allValues = entries.map(([, v]) => v).join('\n');
  assert.equal(/您|工件|子代理|旁路提问|支线提问|沙盒|点数|账户|键入|蜂群|侧车|发起自主对话/.test(allValues), false);
});

test('All 15 supported locales have full dictionaries and prompt specs', () => {
  assert.equal(Object.keys(SUPPORTED_LOCALES).length, 15);
  const zhKeys = Object.keys(loadMergedDictionary('zh-CN').merged);
  assert.ok(zhKeys.length >= 2060, `Expected >= 2060 zh-CN keys, got ${zhKeys.length}`);

  for (const code of Object.keys(SUPPORTED_LOCALES)) {
    const lf = resolveLocaleFiles(code);
    assert.ok(fs.existsSync(lf.promptSpec), `Missing prompt spec for ${code}: ${lf.promptSpec}`);
    const { merged } = loadMergedDictionary(code);
    const keys = Object.keys(merged);
    assert.equal(keys.length, zhKeys.length, `Expected ${zhKeys.length} entries for ${code}, got ${keys.length}`);
    assert.equal(typeof merged['New Conversation'], 'string');
    assert.equal(typeof merged['Settings'], 'string');
    for (const [k, v] of Object.entries(merged)) {
      assert.equal(/[<>]/.test(v), false, `Unsafe angle bracket in ${code} key "${k}": "${v}"`);
    }
  }
  const sg = loadMergedDictionary('zh-SG').merged;
  assert.equal(sg['Email'], '电邮');
});

test('Multi-script validator handles CJK/Kana/Hangul/Thai/Devanagari & Latin (vi/id) while blocking unsafe payloads', () => {
  const nonLatinSample = {
    translations: {
      'Input Box': '输入框',
      'Traditional File': '開啟檔案',
      'Japanese Kana': 'アーティファクト',
      'Korean Hangul': '서브에이전트',
      'Hindi UI': 'सेटिंग्स खोलें',
      'Thai UI': 'ตั้งค่าระบบ',
      'XSS Test': '<script>alert(1)</script>危险',
      'ZeroWidth': '测试\u200b隐形字符',
      'Extra High': '超高',
      'https://example.com': '示例网址',
      'Skipped Item': '',
      'English Only': 'Still English'
    }
  };
  const res1 = validateAndFilterTranslations(nonLatinSample, 'zh-CN');
  assert.equal(Object.keys(res1.accepted).length, 6);
  assert.equal(res1.rejected.length, 5);

  const latinSample = {
    translations: {
      Settings: 'Pengaturan',
      Save: 'Simpan',
      Unchanged: 'Unchanged',
      XSS: '<b>Bahaya</b>'
    }
  };
  const resId = validateAndFilterTranslations(latinSample, 'id');
  assert.deepEqual(resId.accepted, { Settings: 'Pengaturan', Save: 'Simpan' });
  assert.equal(resId.rejected.length, 2);

  const viSample = {
    translations: {
      Settings: 'Cài đặt',
      Save: 'Lưu',
      Cancel: 'Cancel'
    }
  };
  const euSample = {
    translations: {
      Settings: 'Configuración',
      Save: 'Enregistrer',
      Appearance: 'Darstellung',
      SameWord: 'SameWord'
    }
  };
  const resEs = validateAndFilterTranslations(euSample, 'es');
  assert.equal(resEs.accepted && Object.keys(resEs.accepted).length, 3);
  assert.equal(resEs.rejected.length, 1);

  const ruSample = {
    translations: {
      Settings: 'Настройки',
      Appearance: 'Внешний вид',
      EnglishOnly: 'Settings'
    }
  };
  const resRu = validateAndFilterTranslations(ruSample, 'ru');
  assert.deepEqual(resRu.accepted, { Settings: 'Настройки', Appearance: 'Внешний вид' });
  assert.equal(resRu.rejected.length, 1);
});

test('macOS & Linux BSD ps etime parser and spaced .app bundle path parser work accurately', () => {
  assert.equal(parsePosixElapsedSeconds('00:08'), 8);
  assert.equal(parsePosixElapsedSeconds('02:15'), 135);
  assert.equal(parsePosixElapsedSeconds('01:02:03'), 3723);
  assert.equal(parsePosixElapsedSeconds('2-00:00:10'), 172810);

  const macStable = parsePosixHostProcessRow(
    '  4812   00:05 /Applications/Antigravity.app/Contents/MacOS/Antigravity --updated',
    'darwin'
  );
  assert.equal(macStable.channel, 'stable');
  assert.equal(macStable.appBundle, '/Applications/Antigravity.app');
  assert.equal(macStable.ageSec, 5);
  assert.equal(macStable.hasCdpFlag, false);
  assert.equal(macStable.hasUpdatedFlag, true);

  const macInsiders = parsePosixHostProcessRow(
    '  9104   00:14 /Applications/Antigravity - Insiders.app/Contents/MacOS/Antigravity - Insiders --remote-debugging-port=0',
    'darwin'
  );
  assert.equal(macInsiders.channel, 'insiders');
  assert.equal(macInsiders.appBundle, '/Applications/Antigravity - Insiders.app');
  assert.equal(macInsiders.hasCdpFlag, true);

  const macHelper = parsePosixHostProcessRow(
    '  9120   00:14 /Applications/Antigravity.app/Contents/Frameworks/Antigravity Helper (Renderer).app/Contents/MacOS/Antigravity Helper (Renderer) --type=renderer',
    'darwin'
  );
  assert.equal(macHelper, null);

  if (process.platform === 'darwin' || process.platform === 'linux') {
    const psReal = spawnSync('ps', ['-axo', 'pid=,etime=,command='], { encoding: 'utf8', timeout: 3000 });
    assert.equal(psReal.status, 0, 'ps -axo pid=,etime=,command= must succeed on macOS and Linux');
  }
});

test('macOS LaunchAgent plist & pure-shell .app Dock wrapper generate cleanly (validated via plutil on macOS)', () => {
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'agzh-mac-test-'));
  try {
    const plistPath = configureAutostart(true, { skipSystemCommands: true, customHome: tmpHome });
    assert.ok(fs.existsSync(plistPath));

    const appsDir = path.join(tmpHome, 'Applications');
    const createdApps = installMacShellLaunchers(
      [
        { channel: 'stable', appBundle: '/Applications/Antigravity.app' },
        { channel: 'insiders', appBundle: '/Applications/Antigravity - Insiders.app' }
      ],
      appsDir
    );
    assert.equal(createdApps.length, 2);

    const launchSh = fs.readFileSync(path.join(createdApps[1], 'Contents', 'MacOS', 'launch'), 'utf8');
    assert.ok(launchSh.startsWith('#!/bin/sh'));
    assert.ok(launchSh.includes('"/Applications/Antigravity - Insiders.app" --args --remote-debugging-port=0'));

    if (process.platform === 'darwin') {
      const lint1 = spawnSync('/usr/bin/plutil', ['-lint', plistPath], { encoding: 'utf8' });
      assert.equal(lint1.status, 0, `LaunchAgent plist failed plutil validation: ${lint1.stdout} ${lint1.stderr}`);
      const lint2 = spawnSync('/usr/bin/plutil', ['-lint', path.join(createdApps[0], 'Contents', 'Info.plist')], {
        encoding: 'utf8'
      });
      assert.equal(lint2.status, 0, `Wrapper Info.plist failed plutil validation: ${lint2.stdout} ${lint2.stderr}`);
    }

    removeMacShellLaunchers(appsDir);
    configureAutostart(false, { skipSystemCommands: true, customHome: tmpHome });
    assert.equal(fs.existsSync(plistPath), false);
  } finally {
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});

test('Per-locale learned dictionary writes strictly to dict/learned.<locale>.json and supports English reset', () => {
  assert.equal(LOCALE_MENU_OPTIONS.length, 16);
  const jaLearned = resolveLocaleFiles('ja').learnedDict;
  const backupJa = fs.existsSync(jaLearned) ? fs.readFileSync(jaLearned, 'utf8') : '';
  const hadConfig = fs.existsSync(FILES.config);
  const backupConfig = hadConfig ? fs.readFileSync(FILES.config, 'utf8') : '';
  try {
    writeConfigFile({ locale: 'ja' });
    const builder = createPayloadBuilder();
    const first = builder.refreshIfNeeded();
    assert.ok(first.buildId.startsWith('agi18n-ja-'));

    const res = saveLearnedTranslations({ 'Dynamic Test Label': '動的テストラベル' }, 'ja');
    assert.equal(res.addedCount, 1);

    const second = builder.refreshIfNeeded();
    assert.equal(second.changed, true);
    assert.notEqual(second.buildId, first.buildId);

    writeConfigFile({ locale: 'en' });
    const enState = builder.refreshIfNeeded();
    assert.equal(enState.config.enabled, false);
    assert.equal(enState.dictCount, 0);
  } finally {
    if (hadConfig) fs.writeFileSync(FILES.config, backupConfig, 'utf8');
    else if (fs.existsSync(FILES.config)) fs.unlinkSync(FILES.config);
    if (backupJa) fs.writeFileSync(jaLearned, backupJa, 'utf8');
    else if (fs.existsSync(jaLearned)) fs.unlinkSync(jaLearned);
  }
});

test('English mode (enabled: false) mounts MutationObserver without WHATWG attributeFilter TypeError and renders Appearance dropdown dynamically', async () => {
  const vm = await import('node:vm');
  const injectorSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'injector.js'), 'utf8');

  let observerCallback = null;
  let observedOptions = null;

  class StrictMutationObserver {
    constructor(cb) {
      this.cb = cb;
    }
    observe(target, options = {}) {
      // WHATWG DOM Standard check enforced by Chromium V8:
      if ('attributeFilter' in options && options.attributes === false) {
        throw new TypeError(
          "Failed to execute 'observe' on 'MutationObserver': The options object may only set 'attributeFilter' when 'attributes' is true or not present."
        );
      }
      observedOptions = options;
      observerCallback = this.cb;
    }
    disconnect() {
      observerCallback = null;
    }
  }

  const elementsById = new Map();
  let agyCards = [];
  let h2List = [];

  function makeFakeElement(tag) {
    const el = {
      nodeType: 1,
      tagName: String(tag).toUpperCase(),
      id: '',
      className: '',
      textContent: '',
      style: {},
      attributes: new Map(),
      children: [],
      parentElement: null,
      firstChild: null,
      isConnected: true,
      setAttribute(k, v) {
        this.attributes.set(k, String(v));
        if (k === 'id') elementsById.set(String(v), this);
      },
      getAttribute(k) {
        return this.attributes.has(k) ? this.attributes.get(k) : null;
      },
      removeAttribute(k) {
        this.attributes.delete(k);
      },
      appendChild(child) {
        child.parentElement = this;
        this.children.push(child);
        this.firstChild = this.children[0] || null;
        if (child.id) elementsById.set(child.id, child);
        return child;
      },
      insertBefore(child, ref) {
        child.parentElement = this;
        const idx = ref ? this.children.indexOf(ref) : -1;
        if (idx >= 0) this.children.splice(idx, 0, child);
        else this.children.unshift(child);
        this.firstChild = this.children[0] || null;
        if (child.id) elementsById.set(child.id, child);
        return child;
      },
      remove() {
        if (this.id) elementsById.delete(this.id);
      },
      addEventListener() {},
      removeEventListener() {},
      closest(sel) {
        if (sel === '.space-y-2') return this._spaceY2 || null;
        if (sel === '.max-w-2xl') return this._maxW2xl || null;
        return null;
      },
      querySelector() {
        return null;
      },
      querySelectorAll() {
        return [];
      }
    };
    Object.defineProperty(el, 'innerHTML', {
      get() {
        return '';
      },
      set(v) {
        if (v === '') {
          this.children = [];
          this.firstChild = null;
        }
      }
    });
    return el;
  }

  const fakeBody = makeFakeElement('body');
  const fakeHead = makeFakeElement('head');
  const fakeDoc = {
    hidden: false,
    title: 'Antigravity',
    body: fakeBody,
    head: fakeHead,
    createElement: (t) => makeFakeElement(t),
    createElementNS: (_ns, t) => makeFakeElement(t),
    getElementById: (id) => elementsById.get(id) || null,
    querySelectorAll: (sel) => (sel === '.agy-card' ? agyCards : sel === 'h2' ? h2List : []),
    createTreeWalker: (root) => {
      let yielded = false;
      return {
        currentNode: null,
        nextNode() {
          if (!yielded && root && root._h3Text) {
            yielded = true;
            this.currentNode = { nodeType: 3, nodeValue: root._h3Text };
            return this.currentNode;
          }
          return null;
        }
      };
    },
    addEventListener() {},
    removeEventListener() {}
  };

  const sandbox = {
    window: null,
    document: fakeDoc,
    NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1, FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3 },
    MutationObserver: StrictMutationObserver,
    WeakMap,
    Set,
    Map,
    requestAnimationFrame: (fn) => {
      fn();
      return 0;
    },
    cancelAnimationFrame: () => {},
    setTimeout: () => 1,
    clearTimeout: () => {}
  };
  sandbox.window = sandbox;
  sandbox.window.top = sandbox.window;
  sandbox.window.location = { protocol: 'https:', href: 'https://127.0.0.1:60252/?project=outside-of-project' };

  vm.runInNewContext(injectorSrc, sandbox);
  assert.equal(typeof sandbox.window.__AGI18N_BOOT__, 'function');

  // Boot in English mode (enabled: false) BEFORE Settings modal is opened
  sandbox.window.__AGI18N_BOOT__({
    buildId: 'agi18n-en-test',
    locale: 'en',
    enabled: false,
    localeOptions: LOCALE_MENU_OPTIONS,
    dict: {}
  });

  assert.ok(observerCallback, 'MutationObserver must remain active in English mode without throwing TypeError');
  assert.equal('attributeFilter' in observedOptions, false);
  assert.equal(elementsById.has('agi18n-language-row'), false);

  // Simulate user opening Settings -> Appearance modal dynamically
  const fakeH3 = { _h3Text: 'Appearance' };
  const fakeCard = makeFakeElement('div');
  fakeCard._spaceY2 = {
    querySelector: (s) => (s === 'h3' ? fakeH3 : null)
  };
  agyCards = [fakeCard];

  observerCallback([{ type: 'childList', addedNodes: [fakeCard] }]);

  assert.equal(elementsById.has('agi18n-language-row'), true, 'Display Language row must mount dynamically in English mode');
  assert.equal(elementsById.has('agi18n-language-trigger'), true);

  // Simulate Antigravity IDE standalone settings (<h2> Appearance without Theme .agy-card)
  elementsById.clear();
  agyCards = [];
  const ideSectionsWrap = makeFakeElement('div');
  const idePanel = makeFakeElement('div');
  idePanel.children = [makeFakeElement('div'), ideSectionsWrap];
  const fakeIdeH2 = makeFakeElement('h2');
  fakeIdeH2._h3Text = 'Appearance';
  fakeIdeH2._maxW2xl = idePanel;
  h2List = [fakeIdeH2];

  observerCallback([{ type: 'childList', addedNodes: [fakeIdeH2] }]);
  assert.equal(elementsById.has('agi18n-ide-appearance-card'), true, 'IDE standalone settings must create Appearance card');
  assert.equal(elementsById.has('agi18n-language-row'), true, 'Display Language row must mount inside IDE Appearance card');
});

test('Security & transparency gates: MIT license, default-off telemetry/AI sync, and zero force-kill in relauncher', () => {
  assert.equal(DEFAULT_CONFIG.collectUntranslated, false);
  assert.equal(DEFAULT_CONFIG.autoSyncAi, false);

  const pkg = readJsonFile(path.join(PROJECT_ROOT, 'package.json'), {});
  assert.equal(pkg.license, 'MIT');

  const licenseText = fs.readFileSync(path.join(PROJECT_ROOT, 'LICENSE'), 'utf8');
  assert.ok(licenseText.includes('MIT License'));
  assert.ok(licenseText.includes('Permission is hereby granted, free of charge'));
  assert.ok(licenseText.split(/\r?\n/).length >= 18, 'LICENSE must preserve standard multi-line MIT formatting for GitHub Licensee detection');

  const relaunchSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'relaunch.mjs'), 'utf8');
  assert.equal(/-Force\b|SIGKILL\b|taskkill\s+\/F/i.test(relaunchSrc), false, 'relaunch.mjs must never force-kill user processes');

  const cliSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'cli.mjs'), 'utf8');
  assert.ok(cliSrc.includes("'--mode', 'plan', '--sandbox'"), 'sync-ai must enforce plan mode and sandbox isolation');
  assert.ok(cliSrc.includes("args.includes('--with-skill')"), 'SKILL.md installation must be strictly opt-in');
});

test('Chinese Insiders dynamic patterns, multi-word case fallback & React text-node reuse cleanup work accurately', async () => {
  const vm = await import('node:vm');
  const { getLocaleSpec } = await import('../src/locales.mjs');
  const injectorSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'injector.js'), 'utf8');

  let observerCb = null;
  class MockObserver {
    constructor(cb) {
      observerCb = cb;
    }
    observe() {}
    disconnect() {}
  }

  const textNode = {
    nodeType: 3,
    isConnected: true,
    nodeValue: 'Thinking',
    parentElement: { nodeType: 1, tagName: 'SPAN', isConnected: true, closest: () => null }
  };
  const btnEl = {
    nodeType: 1,
    tagName: 'BUTTON',
    isConnected: true,
    attrs: new Map([
      ['aria-label', 'toggle sidebar'],
      ['title', 'Shortcut Ctrl+N for New Conversation']
    ]),
    getAttribute(k) {
      return this.attrs.has(k) ? this.attrs.get(k) : null;
    },
    setAttribute(k, v) {
      this.attrs.set(k, String(v));
    },
    removeAttribute(k) {
      this.attrs.delete(k);
    },
    closest() {
      return null;
    }
  };
  const tokenNode = { nodeType: 3, nodeValue: 'Mcp Tools: 1,568 tokens', parentElement: btnEl };
  const breakdownNode = { nodeType: 3, nodeValue: 'Show 31 breakdowns', parentElement: btnEl };
  const lockedEl = {
    nodeType: 1,
    tagName: 'BUTTON',
    isConnected: true,
    attrs: new Map([['aria-label', 'Model: Gemini 4 Carbon High, Model cannot be changed while the agent is running']]),
    getAttribute(k) {
      return this.attrs.has(k) ? this.attrs.get(k) : null;
    },
    setAttribute(k, v) {
      this.attrs.set(k, String(v));
    },
    removeAttribute(k) {
      this.attrs.delete(k);
    },
    closest() {
      return null;
    }
  };

  const allNodes = [btnEl, lockedEl, textNode, tokenNode, breakdownNode];
  const fakeBody = {
    nodeType: 1,
    tagName: 'BODY',
    isConnected: true,
    closest: () => null,
    getAttribute: () => null,
    setAttribute: () => {},
    removeAttribute: () => {},
    querySelectorAll: () => []
  };

  const sandbox = {
    window: null,
    document: {
      hidden: false,
      title: 'Antigravity Insiders',
      body: fakeBody,
      head: fakeBody,
      getElementById: () => null,
      querySelectorAll: () => [],
      createTreeWalker: (_root, _what, filter) => {
        let idx = 0;
        return {
          currentNode: null,
          nextNode() {
            while (idx < allNodes.length) {
              const candidate = allNodes[idx++];
              const verdict = filter && typeof filter.acceptNode === 'function' ? filter.acceptNode(candidate) : 1;
              if (verdict === 1) {
                this.currentNode = candidate;
                return candidate;
              }
            }
            return null;
          }
        };
      },
      addEventListener() {},
      removeEventListener() {}
    },
    NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1, FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3 },
    MutationObserver: MockObserver,
    WeakMap,
    Set,
    Map,
    requestAnimationFrame: (fn) => {
      fn();
      return 0;
    },
    cancelAnimationFrame: () => {},
    setTimeout: () => 1,
    clearTimeout: () => {}
  };
  sandbox.window = sandbox;
  sandbox.window.top = sandbox.window;
  sandbox.window.location = { protocol: 'https:', href: 'https://127.0.0.1:59678/' };

  vm.runInNewContext(injectorSrc, sandbox);
  const sgSpec = getLocaleSpec('zh-SG');
  const sgDict = loadMergedDictionary('zh-SG').merged;

  sandbox.window.__AGI18N_BOOT__({
    buildId: 'agi18n-zh-SG-test',
    locale: 'zh-SG',
    enabled: true,
    collectUntranslated: true,
    localeOptions: LOCALE_MENU_OPTIONS,
    contextOverrides: sgSpec.contextOverrides,
    patterns: sgSpec.patterns,
    dict: sgDict
  });

  assert.equal(textNode.nodeValue, '正在思考');
  assert.equal(tokenNode.nodeValue, 'MCP 工具：1,568 Token');
  assert.equal(breakdownNode.nodeValue, '展开 31 项明细');
  assert.equal(btnEl.getAttribute('aria-label'), '切换侧边栏');
  assert.equal(btnEl.getAttribute('title'), '「新建对话」的快捷键：Ctrl+N');
  assert.equal(lockedEl.getAttribute('aria-label'), '模型：Gemini 4 Carbon High（Agent 运行期间无法切换模型）');

  // Simulate React reusing textNode for an untranslated dynamic string vs Running task
  textNode.nodeValue = 'Running 检查预览版状态';
  observerCb([{ type: 'characterData', target: textNode }]);
  assert.equal(textNode.nodeValue, '正在运行：检查预览版状态');

  // Simulate dynamic home greeting & marketplace action rules
  textNode.nodeValue = 'Hi Alex, what can we get done today?';
  observerCb([{ type: 'characterData', target: textNode }]);
  assert.equal(textNode.nodeValue, '嗨，Alex，今天想推进点什么？');

  textNode.nodeValue = 'Install GitHub';
  observerCb([{ type: 'characterData', target: textNode }]);
  assert.equal(textNode.nodeValue, '安装 GitHub');

  // Simulate React reusing textNode for an untranslated plain string -> textOrigMap must be cleared
  textNode.nodeValue = 'Completely Unknown Custom Phrase';
  observerCb([{ type: 'characterData', target: textNode }]);
  assert.equal(sandbox.window.__AGI18N_RUNTIME__.textOrigMap.has(textNode), false);
});

test('Opt-in AI thinking/reply language sync defaults to false, switches cleanly, and preserves user rules', () => {
  assert.equal(DEFAULT_CONFIG.syncAiOutputLang, false);
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'agi18n-airule-'));
  try {
    const rulesDir = path.join(tmpHome, '.gemini', 'config', 'rules');
    fs.mkdirSync(rulesDir, { recursive: true });
    const userRule = path.join(rulesDir, '01_user_custom.md');
    fs.writeFileSync(userRule, '# User Custom Rule\n', 'utf8');

    // Default off -> writes nothing
    assert.equal(syncAgentLanguageRule('ja', false, { customHome: tmpHome }), '');
    assert.equal(fs.existsSync(path.join(rulesDir, AI_LANG_RULE_FILENAME)), false);

    // Enabled for Japanese -> writes Japanese rule
    const jaPath = syncAgentLanguageRule('ja', true, { customHome: tmpHome });
    assert.ok(jaPath.endsWith(AI_LANG_RULE_FILENAME));
    assert.ok(fs.readFileSync(jaPath, 'utf8').includes('日本語'));

    // Switch to Russian -> updates rule in place
    syncAgentLanguageRule('ru', true, { customHome: tmpHome });
    assert.ok(fs.readFileSync(jaPath, 'utf8').includes('русском языке'));

    // Switch to English or turn off -> removes managed rule while preserving user rule
    assert.equal(syncAgentLanguageRule('en', true, { customHome: tmpHome }), '');
    assert.equal(fs.existsSync(jaPath), false);
    assert.equal(fs.existsSync(userRule), true);
  } finally {
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});

test('2-in-1 Antigravity IDE channel discovery, JSONC argv.json patching & languagepacks.json registry work cleanly', () => {
  const channels = resolveActiveChannels('auto').map((c) => c.channel);
  assert.deepEqual(channels, ['stable', 'insiders', 'ide', 'vscode']);

  const macIde = parsePosixHostProcessRow(
    '  7210   00:09 /Applications/Antigravity IDE.app/Contents/MacOS/Electron --remote-debugging-port=0',
    'darwin'
  );
  assert.equal(macIde.channel, 'ide');
  assert.equal(macIde.appBundle, '/Applications/Antigravity IDE.app');
  assert.equal(macIde.hasCdpFlag, true);

  const linuxIde = parsePosixHostProcessRow('  8312   00:12 /usr/bin/antigravity-ide', 'linux');
  assert.equal(linuxIde.channel, 'ide');
  assert.equal(linuxIde.hasCdpFlag, false);

  const rawArgv = [
    '// VS Code runtime arguments',
    '{',
    '\t"enable-crash-reporter": true,',
    '\t// Do not edit crash id',
    '\t"crash-reporter-id": "abc-123"',
    '}'
  ].join('\n');
  const patchedZh = patchVscodeArgvJsonc(rawArgv, 'zh-cn');
  assert.ok(patchedZh.includes('// VS Code runtime arguments'));
  assert.ok(patchedZh.includes('"crash-reporter-id": "abc-123",'));
  assert.ok(patchedZh.includes('"locale": "zh-cn"'));

  const patchedRu = patchVscodeArgvJsonc(patchedZh, 'ru');
  assert.ok(patchedRu.includes('"locale": "ru"'));
  assert.equal(patchedRu.includes('"locale": "zh-cn"'), false);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agi18n-ide-reg-'));
  try {
    const userDataDir = path.join(tmpDir, 'userData');
    const extRoot = path.join(tmpDir, 'extensions');
    const extDir = path.join(extRoot, 'ms-ceintl.vscode-language-pack-zh-hans-1.106.0-universal');
    const transDir = path.join(extDir, 'translations');
    fs.mkdirSync(transDir, { recursive: true });
    fs.writeFileSync(path.join(transDir, 'main.i18n.json'), '{"contents":{}}', 'utf8');
    fs.writeFileSync(
      path.join(extDir, 'package.json'),
      JSON.stringify({
        name: 'vscode-language-pack-zh-hans',
        publisher: 'MS-CEINTL',
        version: '1.106.0',
        contributes: {
          localizations: [
            {
              languageId: 'zh-cn',
              localizedLanguageName: '中文(简体)',
              translations: [{ id: 'vscode', path: './translations/main.i18n.json' }]
            }
          ]
        }
      }),
      'utf8'
    );

    const ok = ensureIdeLanguagePacksRegistry(userDataDir, extRoot, 'MS-CEINTL.vscode-language-pack-zh-hans');
    assert.equal(ok, true);
    const reg = JSON.parse(fs.readFileSync(path.join(userDataDir, 'languagepacks.json'), 'utf8'));
    assert.equal(typeof reg['zh-cn']?.hash, 'string');
    assert.ok(reg['zh-cn'].translations.vscode.endsWith('main.i18n.json'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('install.ps1 & install.sh remain pure ASCII/clean and detect existing Node >= 22.13 without triggering fallback download (Issue #1)', () => {
  const ps1Path = path.join(PROJECT_ROOT, 'install.ps1');
  const shPath = path.join(PROJECT_ROOT, 'install.sh');
  const ps1Text = fs.readFileSync(ps1Path, 'utf8');
  const shText = fs.readFileSync(shPath, 'utf8');

  assert.equal(/[^\x00-\x7F]/.test(ps1Text), false, 'install.ps1 must stay strictly ASCII');
  assert.equal(ps1Text.includes('Start-Process -FilePath $NodeExe -ArgumentList'), false);
  assert.ok(shText.includes('Setting up repository in $DEFAULT_INSTALL_DIR ..." >&2'));

  if (process.platform === 'win32') {
    const tmpRepo = fs.mkdtempSync(path.join(os.tmpdir(), 'agi18n-ps1-'));
    try {
      const cmd = [
        '$env:AGY_INSTALLER_IMPORT_ONLY = "1"',
        `. '${ps1Path.replace(/'/g, "''")}'`,
        `$ok = Test-NodeVersionOk '${process.execPath.replace(/'/g, "''")}'`,
        `$resolved = Resolve-NodeBinary '${tmpRepo.replace(/'/g, "''")}'`,
        'Write-Output ("OK=" + $ok + ";RESOLVED=" + $resolved)'
      ].join('; ');
      const run = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', cmd], {
        encoding: 'utf8',
        windowsHide: true,
        timeout: 8000
      });
      assert.equal(run.status, 0, run.stderr || run.stdout);
      assert.match(run.stdout, /OK=True;RESOLVED=.+node\.exe/i);
      assert.equal(fs.existsSync(path.join(tmpRepo, '.runtime')), false, 'Must not create .runtime when system Node >= 22.13 exists');
    } finally {
      fs.rmSync(tmpRepo, { recursive: true, force: true });
    }
  }
});

test('Relaunch preserves custom CLI flags (--proxy-server, workspace paths), Automator proxy env vars, and Windows Taskbar pinned shortcuts', () => {
  const macAutomator = parsePosixHostProcessRow(
    '  5120   00:04 /Applications/Antigravity.app/Contents/MacOS/Antigravity -psn_0_12345 --proxy-server="http://127.0.0.1:7890" "/Users/dev/My Project" --updated',
    'darwin'
  );
  assert.equal(macAutomator.channel, 'stable');
  assert.deepEqual(macAutomator.extraArgs, ['--proxy-server=http://127.0.0.1:7890', '/Users/dev/My Project']);

  const linuxCustom = parsePosixHostProcessRow(
    '  6220   00:03 /usr/bin/antigravity-insiders --proxy-bypass-list=localhost,127.0.0.1 /home/dev/repo',
    'linux'
  );
  assert.equal(linuxCustom.channel, 'insiders');
  assert.deepEqual(linuxCustom.extraArgs, ['--proxy-bypass-list=localhost,127.0.0.1', '/home/dev/repo']);

  const winArgs = extractWinCommandTail(
    '"C:\\Users\\dev\\AppData\\Local\\Programs\\Antigravity\\Antigravity.exe" --proxy-server=socks5://127.0.0.1:1080 "D:\\Code\\Demo App"',
    'C:\\Users\\dev\\AppData\\Local\\Programs\\Antigravity\\Antigravity.exe'
  );
  assert.deepEqual(winArgs, ['--proxy-server=socks5://127.0.0.1:1080', 'D:\\Code\\Demo App']);

  assert.deepEqual(splitCommandArgs('--remote-debugging-port=9222 --flag=1'), ['--flag=1']);

  const macPsEww =
    '/Applications/Antigravity.app/Contents/MacOS/Antigravity PATH=/usr/bin:/bin http_proxy=http://127.0.0.1:7890 https_proxy=http://127.0.0.1:7890 ALL_PROXY=socks5://127.0.0.1:7891 no_proxy=localhost,127.0.0.1 HOME=/Users/dev SECRET_TOKEN=should_not_copy';
  assert.deepEqual(extractProxyEnvFromText(macPsEww, 'space'), {
    http_proxy: 'http://127.0.0.1:7890',
    https_proxy: 'http://127.0.0.1:7890',
    ALL_PROXY: 'socks5://127.0.0.1:7891',
    no_proxy: 'localhost,127.0.0.1'
  });

  const linuxEnviron = [
    'USER=dev',
    'HTTP_PROXY=http://127.0.0.1:8080',
    'HTTPS_PROXY=http://127.0.0.1:8080',
    'API_KEY=ignore_me'
  ].join('\0');
  assert.deepEqual(extractProxyEnvFromText(linuxEnviron, 'nul'), {
    HTTP_PROXY: 'http://127.0.0.1:8080',
    HTTPS_PROXY: 'http://127.0.0.1:8080'
  });

  const relaunchSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'relaunch.mjs'), 'utf8');
  assert.ok(
    relaunchSrc.includes('User Pinned\\\\TaskBar'),
    'Windows shortcut scanner must include pinned Taskbar shortcuts'
  );
});

test('On-demand Electron native context menu hook translates multi-level items, protects custom names, and keeps Array.prototype.map untouched at rest', async () => {
  const vm = await import('node:vm');
  const injectorSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'injector.js'), 'utf8');
  const hadConfig = fs.existsSync(FILES.config);
  const backupConfig = hadConfig ? fs.readFileSync(FILES.config, 'utf8') : '';
  const builder = createPayloadBuilder();
  writeConfigFile({ locale: 'zh-CN', enabled: true });
  const zhSpec = SUPPORTED_LOCALES['zh-CN'];
  const { merged } = loadMergedDictionary('zh-CN');

  const winListeners = new Map();
  let pendingTimerFn = null;

  const fakeBody = {
    nodeType: 1,
    tagName: 'BODY',
    isConnected: true,
    closest: () => null,
    getAttribute: () => null,
    setAttribute: () => {},
    removeAttribute: () => {},
    querySelector: () => null,
    querySelectorAll: () => []
  };

  const fakeDoc = {
    hidden: false,
    title: 'Antigravity',
    body: fakeBody,
    head: { appendChild: () => {} },
    createElement: () => ({ style: {}, setAttribute: () => {}, appendChild: () => {}, remove: () => {} }),
    getElementById: () => null,
    querySelectorAll: () => [],
    createTreeWalker: () => ({ currentNode: null, nextNode: () => null }),
    addEventListener: () => {},
    removeEventListener: () => {}
  };

  const sandbox = {
    window: null,
    document: fakeDoc,
    Array,
    Object,
    WeakMap,
    WeakSet,
    Set,
    Map,
    NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1, FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3 },
    MutationObserver: class {
      observe() {}
      disconnect() {}
    },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
    setTimeout: (fn) => {
      pendingTimerFn = fn;
      return 99;
    },
    clearTimeout: () => {
      pendingTimerFn = null;
    }
  };

  sandbox.window = {
    top: null,
    location: { protocol: 'https:', hostname: '127.0.0.1', href: 'https://127.0.0.1:53454/' },
    electronNative: Object.freeze({ showContextMenu: () => Promise.resolve(null) }),
    addEventListener: (type, fn) => winListeners.set(type, fn),
    removeEventListener: (type) => winListeners.delete(type)
  };
  sandbox.window.top = sandbox.window;

  const nativeMapBefore = Array.prototype.map;
  try {
    vm.runInNewContext(injectorSrc, sandbox);
    sandbox.window.__AGI18N_BOOT__({
      buildId: builder.refreshIfNeeded().buildId,
      locale: 'zh-CN',
      enabled: true,
      dict: merged,
      contextOverrides: zhSpec.contextOverrides,
      patterns: zhSpec.patterns,
      localeOptions: LOCALE_MENU_OPTIONS
    });

    const rt = sandbox.window.__AGI18N_RUNTIME__;
    assert.equal(rt.isNativeMenuHookArmed(), false);
    assert.equal(Array.prototype.map, nativeMapBefore, 'Array.prototype.map must stay untouched at rest');

    // Trigger right-click capture listener
    const ctxHandler = winListeners.get('contextmenu');
    assert.equal(typeof ctxHandler, 'function');
    ctxHandler({ type: 'contextmenu', button: 2 });
    assert.equal(rt.isNativeMenuHookArmed(), true);
    assert.equal(Object.prototype.propertyIsEnumerable.call(Array.prototype, 'map'), false);

    // Simulate Antigravity's native menu builder (Cjb .map with nested submenu)
    const rawItems = [
      { id: 'pin', label: 'Pin', accelerator: '' },
      { type: 'separator' },
      { id: 'fork', label: 'Fork in Current Workspace', accelerator: '' },
      { id: 'open-side', label: 'Side Panel (Default)', accelerator: '' },
      {
        id: 'move-proj',
        label: 'Move to Project',
        accelerator: '',
        items: [
          { id: 'project-user-share', label: 'Share', accelerator: '' },
          { id: 'project-new', label: 'New Project...', accelerator: '' },
          { id: 'group-active', label: 'Active', accelerator: '' },
          { id: 'move-grp', label: 'Move to Group: CoreTeam', accelerator: '' }
        ]
      }
    ];

    function buildMenu(list) {
      return list.map((d) => {
        if (d.type === 'separator') return { type: 'separator' };
        const entry = {
          id: d.id,
          label: d.label,
          type: 'normal',
          checked: false,
          disabled: false,
          accelerator: d.accelerator
        };
        if (d.items) entry.submenu = buildMenu(d.items);
        return entry;
      });
    }

    const built = buildMenu(rawItems);
    assert.equal(built[0].label, '置顶');
    assert.equal(built[2].label, '在当前工作区中分叉');
    assert.equal(built[3].label, '右侧边栏（默认）');
    assert.equal(built[4].label, '移至项目');
    assert.equal(built[4].submenu[0].label, 'Share', 'User project name "Share" must not be translated');
    assert.equal(built[4].submenu[1].label, '新建项目...');
    assert.equal(built[4].submenu[2].label, 'Active', 'User group name "Active" must not be translated');
    assert.equal(built[4].submenu[3].label, '移至分组：CoreTeam');

    // Auto-disarm after 160ms timeout restores native Array.prototype.map
    assert.equal(typeof pendingTimerFn, 'function');
    pendingTimerFn();
    assert.equal(rt.isNativeMenuHookArmed(), false);
    assert.equal(Array.prototype.map, nativeMapBefore, 'Array.prototype.map must restore automatically after window expires');

    rt.teardown(true);
    assert.equal(winListeners.has('contextmenu'), false);
  } finally {
    if (hadConfig) fs.writeFileSync(FILES.config, backupConfig, 'utf8');
    else if (fs.existsSync(FILES.config)) fs.unlinkSync(FILES.config);
    Object.defineProperty(Array.prototype, 'map', {
      value: nativeMapBefore,
      writable: true,
      configurable: true,
      enumerable: false
    });
  }
});

test('PID lock verification rejects reused PIDs (e.g. Weixin.exe or unrelated Node processes) without killing them', () => {
  // 1. Cross-platform command-line matcher
  assert.equal(
    isDaemonCommandLine(
      '"C:\\Program Files\\nodejs\\node.exe" --disable-warning=ExperimentalWarning "C:\\Users\\root1\\.antigravity-langpack\\src\\daemon.mjs"'
    ),
    true
  );
  assert.equal(
    isDaemonCommandLine('/opt/homebrew/bin/node --disable-warning=ExperimentalWarning /Users/dev/.antigravity-langpack/src/daemon.mjs'),
    true
  );
  assert.equal(isDaemonCommandLine('/usr/bin/nodejs /home/dev/antigravity-langpack/src/daemon.mjs'), true);
  assert.equal(isDaemonCommandLine('"C:\\Program Files\\Tencent\\Weixin\\Weixin.exe"'), false);
  assert.equal(isDaemonCommandLine('"C:\\Program Files\\nodejs\\node.exe" "C:\\app\\node_modules\\vite\\bin\\vite.js"'), false);
  assert.equal(isDaemonCommandLine('rg daemon.mjs src/daemon.mjs'), false);

  // 2. Windows tasklist CSV parser (locale-independent)
  assert.equal(parseWinTasklistImageName('"Weixin.exe","33696","Console","1","245,120 K"\r\n', 33696), 'Weixin.exe');
  assert.equal(parseWinTasklistImageName('"node.exe","15924","Console","1","84,672 K"\r\n', 15924), 'node.exe');
  assert.equal(parseWinTasklistImageName('信息: 没有运行的任务匹配指定标准。\r\n', 33696), '');

  // 3. Live OS verification: current test runner is a real node process, NOT src/daemon.mjs!
  //    Before fix: readDaemonPid() blindly called process.kill(pid, 0) and treated it as the daemon,
  //    and stopBackgroundDaemon() would SIGTERM/kill the innocent collided process.
  assert.equal(isLiveDaemonPid(process.pid), false, 'Unrelated live node.exe process must not be mistaken for daemon.mjs');

  const tmpLock = path.join(os.tmpdir(), `agy-langpack-pid-collision-test-${process.pid}-${Date.now()}.pid`);
  try {
    fs.writeFileSync(tmpLock, String(process.pid), 'utf8');
    // stopBackgroundDaemon must NOT kill our own test runner process, and must purge the stale lock file
    const stoppedPid = stopBackgroundDaemon({ lockFile: tmpLock });
    assert.equal(stoppedPid, 0);
    assert.equal(fs.existsSync(tmpLock), false, 'Stale collided PID lock file must be cleaned up automatically');

    // Valid daemon probe preserves PID and returns it cleanly
    fs.writeFileSync(tmpLock, '424242', 'utf8');
    assert.equal(readDaemonPid({ lockFile: tmpLock, probeFn: (p) => p === 424242 }), 424242);
    assert.equal(fs.existsSync(tmpLock), true);
  } finally {
    if (fs.existsSync(tmpLock)) fs.unlinkSync(tmpLock);
  }
});

test('Standard VS Code channel activates strictly when Google.google-antigravity extension is installed', () => {
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'agi18n-vscode-ext-'));
  try {
    // Fake VS Code userDataDir present, but extension NOT installed -> must stay installed: false
    const winCodeDir = path.join(tmpHome, 'AppData', 'Roaming', 'Code');
    const macCodeDir = path.join(tmpHome, 'Library', 'Application Support', 'Code');
    const linCodeDir = path.join(tmpHome, '.config', 'Code');
    fs.mkdirSync(winCodeDir, { recursive: true });
    fs.mkdirSync(macCodeDir, { recursive: true });
    fs.mkdirSync(linCodeDir, { recursive: true });

    const beforeExt = resolveChannelInfo('vscode', { customHome: tmpHome });
    assert.equal(beforeExt.installed, false, 'Plain VS Code without Antigravity extension must remain untouched');

    // Install Google.google-antigravity extension folder -> activates channel cleanly
    const extFolder = path.join(tmpHome, '.vscode', 'extensions', 'google.google-antigravity-1.12.0');
    fs.mkdirSync(extFolder, { recursive: true });
    const afterExt = resolveChannelInfo('vscode', { customHome: tmpHome });
    assert.equal(afterExt.installed, true, 'VS Code with Google.google-antigravity installed must activate channel');

    // Verify POSIX process row parsing for macOS Visual Studio Code.app & Linux /usr/share/code/code
    const macCode = parsePosixHostProcessRow(
      '  9410   00:05 /Applications/Visual Studio Code.app/Contents/MacOS/Electron --remote-debugging-port=0',
      'darwin'
    );
    assert.equal(macCode.channel, 'vscode');
    assert.equal(macCode.appBundle, '/Applications/Visual Studio Code.app');
    assert.equal(macCode.hasCdpFlag, true);

    const linCode = parsePosixHostProcessRow('  9512   00:08 /usr/share/code/code .', 'linux');
    assert.equal(linCode.channel, 'vscode');
    assert.deepEqual(linCode.extraArgs, ['.']);
  } finally {
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});

test('Russian dictionary has full translation coverage and non-CJK limit refresh punctuation', async () => {
  const { merged } = loadMergedDictionary('ru');
  const entries = Object.entries(merged);
  assert.ok(entries.length >= 2893);
  let cyrillicTranslated = 0;
  for (const [k, v] of entries) {
    assert.equal(/[\u3000-\u303f\u3400-\u9fff]/.test(v), false, `Unexpected CJK character in Russian entry "${k}": "${v}"`);
    if (v !== k && /[\u0400-\u04ff]/.test(v)) cyrillicTranslated += 1;
  }
  assert.ok(
    cyrillicTranslated >= Math.floor(entries.length * 0.95),
    `Expected >=95% Cyrillic coverage in Russian dictionary, got ${cyrillicTranslated}/${entries.length}`
  );

  const vm = await import('node:vm');
  const { getLocaleSpec } = await import('../src/locales.mjs');
  const injectorSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'injector.js'), 'utf8');

  function runLimitPattern(localeCode, text) {
    const parentEl = { nodeType: 1, tagName: 'DIV', isConnected: true, closest: () => null, getAttribute: () => null, setAttribute: () => {}, removeAttribute: () => {} };
    const textNode = { nodeType: 3, nodeValue: text, parentElement: parentEl };
    const fakeBody = { nodeType: 1, tagName: 'BODY', isConnected: true, closest: () => null, getAttribute: () => null, setAttribute: () => {}, removeAttribute: () => {}, querySelectorAll: () => [] };
    const sandbox = {
      window: null,
      document: {
        hidden: false,
        title: 'Antigravity',
        body: fakeBody,
        head: fakeBody,
        getElementById: () => null,
        querySelectorAll: () => [],
        createTreeWalker: () => {
          let done = false;
          return {
            currentNode: null,
            nextNode() {
              if (done) return null;
              done = true;
              this.currentNode = textNode;
              return textNode;
            }
          };
        },
        addEventListener() {},
        removeEventListener() {}
      },
      NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1, FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3 },
      MutationObserver: class { observe() {} disconnect() {} },
      WeakMap,
      Set,
      Map,
      requestAnimationFrame: (fn) => (fn(), 0),
      cancelAnimationFrame: () => {},
      setTimeout: () => 1,
      clearTimeout: () => {}
    };
    sandbox.window = sandbox;
    sandbox.window.top = sandbox.window;
    sandbox.window.location = { protocol: 'https:', href: 'https://127.0.0.1:59678/' };
    vm.runInNewContext(injectorSrc, sandbox);
    const spec = getLocaleSpec(localeCode);
    sandbox.window.__AGI18N_BOOT__({
      buildId: `agi18n-${localeCode}-punct-test`,
      locale: localeCode,
      enabled: true,
      localeOptions: LOCALE_MENU_OPTIONS,
      contextOverrides: spec.contextOverrides,
      patterns: spec.patterns,
      dict: loadMergedDictionary(localeCode).merged
    });
    return textNode.nodeValue;
  }

  assert.equal(
    runLimitPattern('ru', 'You have used some of your 5-hour limit, it will fully refresh in 2h.'),
    'Часть 5-часового лимита использована, полное восстановление через 2 ч.'
  );
  assert.equal(
    runLimitPattern('ru', 'You have used some of your weekly limit, it will fully refresh in 3d.'),
    'Часть лимита (Недельный) использована, полное восстановление через 3 дн.'
  );
  assert.equal(
    runLimitPattern('zh-CN', 'You have used some of your 5-hour limit, it will fully refresh in 2h.'),
    '你已使用部分 5 小时限额，将在 2 小时后完全恢复。'
  );
});

test('cli.mjs relaunch toggle and installer offline --stop/--uninstall flags work without network (Issue #3)', () => {
  const cfgPath = path.join(PROJECT_ROOT, 'dict', 'config.json');
  const origCfg = fs.existsSync(cfgPath) ? fs.readFileSync(cfgPath, 'utf8') : null;

  try {
    const offRes = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', path.join(PROJECT_ROOT, 'cli.mjs'), 'relaunch', 'off'], {
      encoding: 'utf8',
      timeout: 5000
    });
    assert.equal(offRes.status, 0, offRes.stderr);
    assert.equal(JSON.parse(offRes.stdout).autoRelaunchCdp, false);

    const onRes = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', path.join(PROJECT_ROOT, 'cli.mjs'), 'relaunch', 'on'], {
      encoding: 'utf8',
      timeout: 5000
    });
    assert.equal(onRes.status, 0, onRes.stderr);
    assert.equal(JSON.parse(onRes.stdout).autoRelaunchCdp, true);
  } finally {
    if (origCfg !== null) {
      fs.writeFileSync(cfgPath, origCfg, 'utf8');
    }
  }

  // Verify install.ps1 -Stop exits 0 cleanly offline when AGY_LANGPACK_HOME points to a non-existent folder
  if (process.platform === 'win32') {
    const fakeHome = path.join(os.tmpdir(), `agy-no-install-${process.pid}-${Date.now()}`);
    const psStop = spawnSync(
      'powershell',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(PROJECT_ROOT, 'install.ps1'), '-Stop'],
      {
        encoding: 'utf8',
        windowsHide: true,
        timeout: 6000,
        env: { ...process.env, AGY_LANGPACK_HOME: fakeHome }
      }
    );
    assert.equal(psStop.status, 0, psStop.stderr);
    assert.match(psStop.stdout, /already stopped\/uninstalled/i);
  }
});

test('Clone traffic history merger preserves cumulative records across rolling windows and renders clean SVG', async () => {
  const { mergeCloneTrafficHistory, renderCloneHistorySvg } = await import('../src/update-clone-chart.mjs');
  const firstWindow = mergeCloneTrafficHistory(null, {
    count: 3306,
    uniques: 2363,
    clones: [
      { timestamp: '2026-11-22T00:00:00Z', count: 0, uniques: 0 },
      { timestamp: '2026-11-23T00:00:00Z', count: 116, uniques: 41 },
      { timestamp: '2026-11-24T00:00:00Z', count: 143, uniques: 98 },
      { timestamp: '2026-11-28T00:00:00Z', count: 3047, uniques: 2429 }
    ]
  });
  assert.equal(firstWindow.totalUniqueClones, 2363);
  assert.equal(firstWindow.totalClones, 3306);

  // Simulate future window where 11-22/11-23 dropped off GitHub's 14-day API response
  const nextWindow = mergeCloneTrafficHistory(firstWindow, {
    count: 3200,
    uniques: 2300,
    clones: [
      { timestamp: '2026-11-28T00:00:00Z', count: 3047, uniques: 2429 },
      { timestamp: '2026-11-29T00:00:00Z', count: 400, uniques: 300 }
    ]
  });
  assert.ok(nextWindow.totalUniqueClones > 2363);
  assert.equal(nextWindow.totalClones, 3706);

  const svg = renderCloneHistorySvg(firstWindow);
  assert.match(svg, /^<svg\b/);
  assert.match(svg, /2,363 unique/);
});

test('Vietnamese locale has zero Chinese fallback patterns and always_on AI rule frontmatter', () => {
  const zhSpec = getLocaleSpec('zh-CN');
  const viSpec = getLocaleSpec('vi');
  const cjkRe = /[\u4e00-\u9fff]/;

  for (const section of ['contextOverrides', 'patterns']) {
    const zhObj = zhSpec[section] || {};
    const viObj = viSpec[section] || {};
    for (const key of Object.keys(zhObj)) {
      const val = viObj[key];
      assert.notEqual(val, undefined, `vi.${section}.${key} must be defined`);
      if (typeof val === 'string') {
        assert.equal(cjkRe.test(val), false, `vi.${section}.${key} must not contain CJK: ${val}`);
      } else if (Array.isArray(val)) {
        for (const item of val) {
          assert.equal(cjkRe.test(item), false, `vi.${section}.${key} array item must not contain CJK: ${item}`);
        }
      } else if (typeof val === 'object' && val !== null) {
        for (const subKey of Object.keys(zhObj[key] || {})) {
          assert.notEqual(val[subKey], undefined, `vi.${section}.${key}.${subKey} must be defined`);
          assert.equal(cjkRe.test(String(val[subKey])), false, `vi.${section}.${key}.${subKey} must not contain CJK`);
        }
      }
    }
  }

  assert.equal(viSpec.patterns.showBreakdowns.replace('{0}', '44'), 'Mở rộng 44 mục chi tiết');

  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'agi18n-virule-'));
  try {
    const viRulePath = syncAgentLanguageRule('vi', true, { customHome: tmpHome });
    const ruleText = fs.readFileSync(viRulePath, 'utf8');
    assert.match(ruleText, /^---\r?\ntrigger: always_on\r?\n---/);
    assert.ok(ruleText.includes('Tiếng Việt'));
  } finally {
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});

test('All 15 locales define full dynamic patterns, matching placeholders, and zero cross-locale CJK fallback', () => {
  const zhSpec = getLocaleSpec('zh-CN');
  const phRe = /\{[a-zA-Z0-9_]+\}/g;
  const cjkRe = /[\u4e00-\u9fff]/;

  for (const code of Object.keys(SUPPORTED_LOCALES)) {
    const spec = getLocaleSpec(code);

    for (const key of Object.keys(zhSpec.contextOverrides)) {
      assert.notEqual(spec.contextOverrides[key], undefined, `${code}.contextOverrides.${key} must be defined`);
    }

    for (const [key, zhVal] of Object.entries(zhSpec.patterns)) {
      const val = spec.patterns[key];
      assert.notEqual(val, undefined, `${code}.patterns.${key} must be defined`);
      if (typeof zhVal === 'string') {
        assert.equal(typeof val, 'string', `${code}.patterns.${key} must be a string`);
        const zhPh = (zhVal.match(phRe) || []).sort().join(',');
        const locPh = (val.match(phRe) || []).sort().join(',');
        assert.equal(locPh, zhPh, `${code}.patterns.${key} placeholders must match zh-CN`);
      } else if (typeof zhVal === 'object' && zhVal !== null && !Array.isArray(zhVal)) {
        for (const subKey of Object.keys(zhVal)) {
          assert.notEqual(val?.[subKey], undefined, `${code}.patterns.${key}.${subKey} must be defined`);
        }
      }
    }

    if (!code.startsWith('zh-') && code !== 'ja') {
      const serialized = JSON.stringify({ ctx: spec.contextOverrides, pat: spec.patterns });
      assert.equal(cjkRe.test(serialized), false, `${code} dynamic patterns/overrides must not leak CJK characters`);
    }
  }
});

test('Multi-TextNode leaf coalescing, Context Window Free disambiguation & AI Studio inline link phrase work across SVO/SOV', () => {
  const vm = { runInNewContext: (code, ctx) => new Function('with(this) { ' + code + ' }').call(ctx) };
  const injectorSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'injector.js'), 'utf8');
  let observerCb = null;

  class MockObserver {
    constructor(cb) {
      observerCb = cb;
    }
    observe() {}
    disconnect() {}
  }

  const mkEl = (tag, attrs = {}, parent = null) => {
    const attrMap = new Map(Object.entries(attrs));
    const el = {
      nodeType: 1,
      tagName: tag.toUpperCase(),
      isConnected: true,
      parentElement: parent,
      childNodes: [],
      children: [],
      get childElementCount() {
        return this.children.length;
      },
      get textContent() {
        return this.childNodes.map((c) => (c.nodeType === 3 ? c.nodeValue : c.textContent)).join('');
      },
      getAttribute: (k) => (attrMap.has(k) ? attrMap.get(k) : null),
      setAttribute: (k, v) => attrMap.set(k, String(v)),
      removeAttribute: (k) => attrMap.delete(k),
      querySelectorAll: () => [],
      closest(sel) {
        if (sel === '[data-testid="context-usage-panel"]') {
          let cur = this;
          while (cur) {
            if (cur.getAttribute && cur.getAttribute('data-testid') === 'context-usage-panel') return cur;
            cur = cur.parentElement;
          }
        }
        return null;
      }
    };
    if (parent) {
      parent.childNodes.push(el);
      parent.children.push(el);
    }
    return el;
  };

  const mkText = (val, parent) => {
    const tn = { nodeType: 3, nodeValue: val, isConnected: true, parentElement: parent };
    parent.childNodes.push(tn);
    return tn;
  };

  const fakeBody = mkEl('body');
  const ctxPanel = mkEl('div', { 'data-testid': 'context-usage-panel' }, fakeBody);
  const pctSpan = mkEl('span', {}, ctxPanel);
  const pctNum = mkText('9', pctSpan);
  const pctLabel = mkText('% used', pctSpan);

  const tokSpan = mkEl('span', {}, ctxPanel);
  mkText('44.6K', tokSpan);
  mkText(' of', tokSpan);
  mkText(' ', tokSpan);
  mkText('512K', tokSpan);
  mkText(' tokens', tokSpan);

  const freeDt = mkEl('dt', {}, ctxPanel);
  const freeText = mkText('Free', freeDt);

  const apiP = mkEl('p', {}, fakeBody);
  const addLead = mkText('Add ', apiP);
  const linkSpan = mkEl('span', {}, apiP);
  const linkText = mkText('your Google AI Studio key', linkSpan);
  const tailText = mkText(' to use Gemini models at API pricing for chats on this computer.', apiP);

  const walkNodes = (root, out = []) => {
    for (const c of root.childNodes || []) {
      out.push(c);
      if (c.nodeType === 1) walkNodes(c, out);
    }
    return out;
  };

  const sandbox = {
    window: null,
    document: {
      hidden: false,
      title: 'Antigravity Insiders',
      body: fakeBody,
      head: fakeBody,
      getElementById: () => null,
      querySelectorAll: () => [],
      createTreeWalker: (root, what, filter) => {
        const list = walkNodes(root);
        let idx = 0;
        const skipSubtrees = new Set();
        const hasRejectedAncestor = (n) => {
          let p = n.parentElement;
          while (p && p !== root) {
            if (skipSubtrees.has(p)) return true;
            p = p.parentElement;
          }
          return false;
        };
        return {
          currentNode: null,
          nextNode() {
            while (idx < list.length) {
              const cand = list[idx++];
              if (hasRejectedAncestor(cand)) continue;
              if (cand.nodeType === 1 && !(what & 1)) continue;
              if (cand.nodeType === 3 && !(what & 4)) continue;
              const verdict = filter?.acceptNode ? filter.acceptNode(cand) : 1;
              if (verdict === 2 && cand.nodeType === 1) {
                skipSubtrees.add(cand);
                continue;
              }
              if (verdict === 1) {
                this.currentNode = cand;
                return cand;
              }
            }
            return null;
          }
        };
      },
      addEventListener() {},
      removeEventListener() {}
    },
    NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1, FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3 },
    MutationObserver: MockObserver,
    WeakMap,
    Set,
    Map,
    requestAnimationFrame: (fn) => {
      fn();
      return 0;
    },
    cancelAnimationFrame: () => {},
    setTimeout: () => 1,
    clearTimeout: () => {}
  };
  sandbox.window = sandbox;
  sandbox.window.top = sandbox.window;
  sandbox.window.location = { protocol: 'https:', href: 'https://127.0.0.1:65119/' };

  vm.runInNewContext(injectorSrc, sandbox);

  const zhSpec = getLocaleSpec('zh-CN');
  const zhDict = loadMergedDictionary('zh-CN').merged;
  sandbox.window.__AGI18N_BOOT__({
    buildId: 'agi18n-zh-coalesce',
    locale: 'zh-CN',
    enabled: true,
    localeOptions: LOCALE_MENU_OPTIONS,
    contextOverrides: zhSpec.contextOverrides,
    patterns: zhSpec.patterns,
    dict: zhDict
  });

  assert.equal(pctSpan.textContent, '已用 9%');
  assert.equal(tokSpan.textContent, '44.6K / 512K Token');
  assert.equal(freeText.nodeValue, '剩余可用');
  assert.equal(apiP.textContent, '添加你的 Google AI Studio 密钥，即可在当前电脑对话中按 API 计费使用 Gemini 模型。');

  // React updates percentage number node from 9 -> 55
  pctNum.nodeValue = '55';
  observerCb([{ type: 'characterData', target: pctNum }]);
  assert.equal(pctSpan.textContent, '已用 55%');

  // Switch live to Japanese (SOV word order for inline link sentence)
  const jaSpec = getLocaleSpec('ja');
  const jaDict = loadMergedDictionary('ja').merged;
  sandbox.window.__AGI18N_BOOT__({
    buildId: 'agi18n-ja-coalesce',
    locale: 'ja',
    enabled: true,
    localeOptions: LOCALE_MENU_OPTIONS,
    contextOverrides: jaSpec.contextOverrides,
    patterns: jaSpec.patterns,
    dict: jaDict
  });
  assert.equal(pctSpan.textContent, '55% 使用中');
  assert.equal(freeText.nodeValue, '空き容量');
  assert.equal(addLead.nodeValue, '');
  assert.equal(linkText.nodeValue, 'Google AI Studio キー');
  assert.equal(apiP.textContent, 'Google AI Studio キーを追加すると、このコンピュータのチャットで API 料金にて Gemini モデルを利用できます。');

  // Restore to English cleanly restores split TextNodes
  sandbox.window.__AGI18N_BOOT__({
    buildId: 'agi18n-en-restore',
    locale: 'en',
    enabled: false,
    localeOptions: LOCALE_MENU_OPTIONS,
    contextOverrides: {},
    patterns: {},
    dict: {}
  });
  assert.equal(pctNum.nodeValue, '55');
  assert.equal(pctLabel.nodeValue, '% used');
  assert.equal(tokSpan.textContent, '44.6K of 512K tokens');
  assert.equal(freeText.nodeValue, 'Free');
  assert.equal(tailText.nodeValue, ' to use Gemini models at API pricing for chats on this computer.');
});

test('Custom dictionary overrides/exemptions, Slavic/European pluralization, control scope locks & dynamic exclusion rollback work', () => {
  // 1. Custom dictionary override + exemption
  const tmpCustom = path.join(os.tmpdir(), `ag-custom-test-${Date.now()}.json`);
  try {
    fs.writeFileSync(
      tmpCustom,
      JSON.stringify({
        Settings: '偏好中心',
        Artifacts: '',
        Subagents: 'Subagents'
      }),
      'utf8'
    );
    const { merged, exemptions } = loadMergedDictionary('zh-CN', { customDictPath: tmpCustom });
    assert.equal(merged.Settings, '偏好中心');
    assert.equal(merged.Artifacts, undefined);
    assert.equal(merged.Subagents, undefined);
    assert.ok(exemptions.includes('Artifacts'));
    assert.ok(exemptions.includes('Subagents'));
  } finally {
    fs.rmSync(tmpCustom, { force: true });
  }

  // 2. Injector VM verification for pluralization, scope locks, Show N More & dynamic exclusion rollback
  const vm = { runInNewContext: (code, ctx) => new Function('with(this) { ' + code + ' }').call(ctx) };
  const injectorSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'injector.js'), 'utf8');
  let observerCb = null;
  class MockObserver {
    constructor(cb) {
      observerCb = cb;
    }
    observe() {}
    disconnect() {}
  }

  const mkEl = (tag, attrs = {}, parent = null) => {
    const attrMap = new Map(Object.entries(attrs));
    const el = {
      nodeType: 1,
      tagName: tag.toUpperCase(),
      isConnected: true,
      parentElement: parent,
      childNodes: [],
      children: [],
      get childElementCount() {
        return this.children.length;
      },
      get textContent() {
        return this.childNodes.map((c) => (c.nodeType === 3 ? c.nodeValue : c.textContent)).join('');
      },
      getAttribute: (k) => (attrMap.has(k) ? attrMap.get(k) : null),
      setAttribute: (k, v) => attrMap.set(k, String(v)),
      removeAttribute: (k) => attrMap.delete(k),
      querySelectorAll: () => [],
      closest(sel) {
        let cur = this;
        while (cur) {
          if (sel.includes('contenteditable="true"') && cur.getAttribute('contenteditable') === 'true') return cur;
          if (sel.includes('data-agi18n-ignore="true"') && cur.getAttribute('data-agi18n-ignore') === 'true') return cur;
          if (sel.includes('button') && cur.tagName === 'BUTTON') return cur;
          if (sel.includes('[role="menuitem"]') && cur.getAttribute('role') === 'menuitem') return cur;
          cur = cur.parentElement;
        }
        return null;
      }
    };
    if (parent) {
      parent.childNodes.push(el);
      parent.children.push(el);
    }
    return el;
  };
  const mkText = (val, parent) => {
    const tn = { nodeType: 3, nodeValue: val, isConnected: true, parentElement: parent };
    parent.childNodes.push(tn);
    return tn;
  };

  const fakeBody = mkEl('body');
  const showMoreBtn = mkEl('button', {}, fakeBody);
  const showMoreTxt = mkText('Show 2 More', showMoreBtn);

  const forkBtn = mkEl('button', {}, fakeBody);
  const forkBtnTxt = mkText('Fork', forkBtn);
  const forkPlainDiv = mkEl('div', {}, fakeBody);
  const forkPlainTxt = mkText('Fork', forkPlainDiv);

  const editableCard = mkEl('div', {}, fakeBody);
  const editableTxt = mkText('Restore Conversation', editableCard);

  const ruTask1 = mkText('1 task running', mkEl('span', {}, fakeBody));
  const ruTask2 = mkText('2 tasks running', mkEl('span', {}, fakeBody));
  const ruTask5 = mkText('5 tasks running', mkEl('span', {}, fakeBody));
  const ruTask11 = mkText('11 tasks running', mkEl('span', {}, fakeBody));
  const ruTask21 = mkText('21 tasks running', mkEl('span', {}, fakeBody));

  const deFiles1 = mkText('1 file changed', mkEl('span', {}, fakeBody));
  const deFiles3 = mkText('3 files changed', mkEl('span', {}, fakeBody));

  const walkNodes = (root, out = []) => {
    for (const c of root.childNodes || []) {
      out.push(c);
      if (c.nodeType === 1) walkNodes(c, out);
    }
    return out;
  };

  const sandbox = {
    window: null,
    document: {
      hidden: false,
      title: 'Antigravity',
      body: fakeBody,
      head: fakeBody,
      getElementById: () => null,
      querySelectorAll: () => [],
      createTreeWalker: (root, what, filter) => {
        const list = walkNodes(root);
        let idx = 0;
        const skipSubtrees = new Set();
        const hasRejectedAncestor = (n) => {
          let p = n.parentElement;
          while (p && p !== root) {
            if (skipSubtrees.has(p)) return true;
            p = p.parentElement;
          }
          return false;
        };
        return {
          currentNode: null,
          nextNode() {
            while (idx < list.length) {
              const cand = list[idx++];
              if (hasRejectedAncestor(cand)) continue;
              if (cand.nodeType === 1 && !(what & 1)) continue;
              if (cand.nodeType === 3 && !(what & 4)) continue;
              const verdict = filter?.acceptNode ? filter.acceptNode(cand) : 1;
              if (verdict === 2 && cand.nodeType === 1) {
                skipSubtrees.add(cand);
                continue;
              }
              if (verdict === 1) {
                this.currentNode = cand;
                return cand;
              }
            }
            return null;
          }
        };
      },
      addEventListener() {},
      removeEventListener() {}
    },
    NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1, FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3 },
    MutationObserver: MockObserver,
    WeakMap,
    Set,
    Map,
    requestAnimationFrame: (fn) => {
      fn();
      return 0;
    },
    cancelAnimationFrame: () => {},
    setTimeout: () => 1,
    clearTimeout: () => {}
  };
  sandbox.window = sandbox;
  sandbox.window.top = sandbox.window;
  sandbox.window.location = { protocol: 'https:', href: 'https://127.0.0.1:65119/' };

  vm.runInNewContext(injectorSrc, sandbox);

  // Boot zh-CN: verify Show 2 More, Fork control scope lock, and dynamic exclusion rollback
  const zhSpec = getLocaleSpec('zh-CN');
  const zhDict = loadMergedDictionary('zh-CN').merged;
  sandbox.window.__AGI18N_BOOT__({
    buildId: 'agi18n-zh-v190',
    locale: 'zh-CN',
    enabled: true,
    customExemptions: [],
    localeOptions: LOCALE_MENU_OPTIONS,
    contextOverrides: zhSpec.contextOverrides,
    patterns: zhSpec.patterns,
    dict: zhDict
  });

  assert.equal(showMoreTxt.nodeValue, '再显示 2 项');
  assert.equal(forkBtnTxt.nodeValue, zhDict.Fork);
  assert.equal(forkPlainTxt.nodeValue, 'Fork', 'Ambiguous single word outside interactive controls must stay untouched');
  assert.equal(editableTxt.nodeValue, '恢复对话');

  // Dynamic attribute mutation turns editableCard into contenteditable="true" -> auto rollback to English
  editableCard.setAttribute('contenteditable', 'true');
  observerCb([{ type: 'attributes', attributeName: 'contenteditable', target: editableCard }]);
  assert.equal(editableTxt.nodeValue, 'Restore Conversation');

  // Boot Russian: verify 3-way Slavic pluralization (1 / 2..4 / 5..20 / 21)
  const ruSpec = getLocaleSpec('ru');
  const ruDict = loadMergedDictionary('ru').merged;
  sandbox.window.__AGI18N_BOOT__({
    buildId: 'agi18n-ru-v190',
    locale: 'ru',
    enabled: true,
    localeOptions: LOCALE_MENU_OPTIONS,
    contextOverrides: ruSpec.contextOverrides,
    patterns: ruSpec.patterns,
    dict: ruDict
  });
  assert.equal(ruTask1.nodeValue, '1 задача выполняется');
  assert.equal(ruTask2.nodeValue, '2 задачи выполняются');
  assert.equal(ruTask5.nodeValue, '5 задач выполняется');
  assert.equal(ruTask11.nodeValue, '11 задач выполняется');
  assert.equal(ruTask21.nodeValue, '21 задача выполняется');

  // Boot German: verify 2-way singular/plural
  const deSpec = getLocaleSpec('de');
  const deDict = loadMergedDictionary('de').merged;
  sandbox.window.__AGI18N_BOOT__({
    buildId: 'agi18n-de-v190',
    locale: 'de',
    enabled: true,
    localeOptions: LOCALE_MENU_OPTIONS,
    contextOverrides: deSpec.contextOverrides,
    patterns: deSpec.patterns,
    dict: deDict
  });
  assert.equal(deFiles1.nodeValue, '1 Datei geändert');
  assert.equal(deFiles3.nodeValue, '3 Dateien geändert');
});

test('v1.10.0 official Gemini API key, Stable 2.39.0 permission cards, banked resets & Insiders 20261210 dynamic patterns work end-to-end', () => {
  // 1. Verify bundled zh-CN dictionary includes core v1.10.0 UI strings
  const zhSpec = getLocaleSpec('zh-CN');
  const zhDict = loadMergedDictionary('zh-CN').merged;
  for (const key of [
    'Allow write access to this path?',
    'Yes, allow this time',
    '(tell the agent what to do instead)',
    'Run commands in sandbox; ask before sensitive operations.',
    'From settings',
    'Gemini API key',
    'Manage API Key',
    'Using your Gemini API key',
    'Banked Resets',
    'Voice dictation error'
  ]) {
    assert.equal(typeof zhDict[key], 'string', `zh-CN dictionary missing v1.10.0 key: ${key}`);
    assert.ok(zhDict[key].length > 0, `zh-CN dictionary empty v1.10.0 value: ${key}`);
  }

  // 2. Injector VM verification for API key templates, permission card <strong> splits, control locks & banked resets
  const vm = { runInNewContext: (code, ctx) => new Function('with(this) { ' + code + ' }').call(ctx) };
  const injectorSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'injector.js'), 'utf8');
  class MockObserver {
    observe() {}
    disconnect() {}
  }

  const mkEl = (tag, attrs = {}, parent = null) => {
    const attrMap = new Map(Object.entries(attrs));
    const el = {
      nodeType: 1,
      tagName: tag.toUpperCase(),
      isConnected: true,
      parentElement: parent,
      childNodes: [],
      children: [],
      get childElementCount() {
        return this.children.length;
      },
      get textContent() {
        return this.childNodes.map((c) => (c.nodeType === 3 ? c.nodeValue : c.textContent)).join('');
      },
      getAttribute: (k) => (attrMap.has(k) ? attrMap.get(k) : null),
      setAttribute: (k, v) => attrMap.set(k, String(v)),
      removeAttribute: (k) => attrMap.delete(k),
      querySelectorAll: () => [],
      closest(sel) {
        let cur = this;
        while (cur) {
          if (sel.includes('contenteditable="true"') && cur.getAttribute('contenteditable') === 'true') return cur;
          if (sel.includes('data-agi18n-ignore="true"') && cur.getAttribute('data-agi18n-ignore') === 'true') return cur;
          if (sel.includes('button') && cur.tagName === 'BUTTON') return cur;
          if (/(?:^|,)\s*label(?:\s*,|$)/.test(sel) && cur.tagName === 'LABEL') return cur;
          if (sel.includes('[data-testid="ask-question-option-text"]') && cur.getAttribute('data-testid') === 'ask-question-option-text') {
            return cur;
          }
          if (sel.includes('[data-testid="banked-resets-count"]') && cur.getAttribute('data-testid') === 'banked-resets-count') {
            return cur;
          }
          cur = cur.parentElement;
        }
        return null;
      }
    };
    if (parent) {
      parent.childNodes.push(el);
      parent.children.push(el);
    }
    return el;
  };
  const mkText = (val, parent) => {
    const tn = { nodeType: 3, nodeValue: val, isConnected: true, parentElement: parent };
    parent.childNodes.push(tn);
    return tn;
  };

  const fakeBody = mkEl('body');

  // Official API key dynamic patterns + Relaunch/Reset control scope locks
  const relaunchNotice = mkText('Changes take effect after relaunching Antigravity.', mkEl('span', {}, fakeBody));
  const relaunchFail = mkText('Failed to relaunch Antigravity Insiders. Please relaunch manually.', mkEl('span', {}, fakeBody));
  const savedKeyTxt = mkText('Saved Gemini API key ending in Ab12', mkEl('span', {}, fakeBody));
  const relaunchBtnTxt = mkText('Relaunch', mkEl('button', {}, fakeBody));
  const relaunchPlainTxt = mkText('Relaunch', mkEl('div', {}, fakeBody));
  const resetBtnTxt = mkText('Reset', mkEl('button', {}, fakeBody));
  const resetPlainTxt = mkText('Reset', mkEl('div', {}, fakeBody));

  // Permission card: screenshot 1 & 2 static + write-in textarea + No scope lock + <strong> split options
  const permHeader = mkText('Allow write access to this path?', mkEl('div', {}, fakeBody));
  const permYesOnce = mkText('Yes, allow this time', mkEl('div', { 'data-testid': 'ask-question-option-text' }, fakeBody));
  const writeinLabel = mkEl('label', {}, fakeBody);
  const noInLabelTxt = mkText('No', mkEl('span', {}, writeinLabel));
  const writeinTextarea = mkEl('textarea', {
    'data-testid': 'ask-question-writein',
    placeholder: '(tell the agent what to do instead)'
  }, writeinLabel);
  const noPlainTxt = mkText('No', mkEl('div', {}, fakeBody));

  const splitOpt1 = mkEl('div', { 'data-testid': 'ask-question-option-text' }, fakeBody);
  mkText("Yes, and always allow '", splitOpt1);
  mkText('foo.py', mkEl('strong', {}, splitOpt1));
  mkText("' in this conversation", splitOpt1);

  const splitOpt2 = mkEl('div', { 'data-testid': 'ask-question-option-text' }, fakeBody);
  mkText('Yes, allow ', splitOpt2);
  mkText('example.com', mkEl('strong', {}, splitOpt2));
  mkText(' in this conversation', splitOpt2);

  const permMenuDesc = mkText('Run commands in sandbox; ask before sensitive operations.', mkEl('div', {}, fakeBody));
  const fromSettingsTxt = mkText('From settings', mkEl('span', {}, fakeBody));
  const fromWorkflowTxt = mkText('From workflow: deploy-prod', mkEl('span', {}, fakeBody));
  const yourSurfaceTxt = mkText('Your This Computer setting', mkEl('span', {}, fakeBody));
  const yourDynSurfaceTxt = mkText('Your Dev Container setting', mkEl('span', {}, fakeBody));
  const reqPermTxt = mkText('Requesting permission to run (unsandboxed) npm test', mkEl('span', {}, fakeBody));

  // Banked Resets & Insiders 20261210 dynamic patterns
  const redeemedTxt = mkText('Redeemed Weekly Reset! Gemini 4 Pro is back to 100%.', mkEl('span', {}, fakeBody));
  const expiresTxt = mkText('Monthly Reset · Expires Jan 5 (3d left)', mkEl('span', {}, fakeBody));
  const bankedCountBox = mkEl('div', { 'data-testid': 'banked-resets-count' }, fakeBody);
  mkText('3', mkEl('span', {}, bankedCountBox));
  const bankedAvailTxt = mkText('available', mkEl('span', {}, bankedCountBox));
  const plainAvailTxt = mkText('available', mkEl('span', {}, fakeBody));
  const updateHostTxt = mkText('Update Antigravity on my-server', mkEl('span', {}, fakeBody));
  const skipCountTxt = mkText('Skip (3)', mkEl('button', {}, fakeBody));
  const showAllCountTxt = mkText('Show all (12)', mkEl('button', {}, fakeBody));

  const walkNodes = (root, out = []) => {
    for (const c of root.childNodes || []) {
      out.push(c);
      if (c.nodeType === 1) walkNodes(c, out);
    }
    return out;
  };

  const sandbox = {
    window: null,
    document: {
      hidden: false,
      title: 'Antigravity',
      body: fakeBody,
      head: fakeBody,
      getElementById: () => null,
      querySelectorAll: () => [],
      createTreeWalker: (root, what, filter) => {
        const list = walkNodes(root);
        let idx = 0;
        const skipSubtrees = new Set();
        const hasRejectedAncestor = (n) => {
          let p = n.parentElement;
          while (p && p !== root) {
            if (skipSubtrees.has(p)) return true;
            p = p.parentElement;
          }
          return false;
        };
        return {
          currentNode: null,
          nextNode() {
            while (idx < list.length) {
              const cand = list[idx++];
              if (hasRejectedAncestor(cand)) continue;
              if (cand.nodeType === 1 && !(what & 1)) continue;
              if (cand.nodeType === 3 && !(what & 4)) continue;
              const verdict = filter?.acceptNode ? filter.acceptNode(cand) : 1;
              if (verdict === 2 && cand.nodeType === 1) {
                skipSubtrees.add(cand);
                continue;
              }
              if (verdict === 1) {
                this.currentNode = cand;
                return cand;
              }
            }
            return null;
          }
        };
      },
      addEventListener() {},
      removeEventListener() {}
    },
    NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1, FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3 },
    MutationObserver: MockObserver,
    WeakMap,
    Set,
    Map,
    requestAnimationFrame: (fn) => {
      fn();
      return 0;
    },
    cancelAnimationFrame: () => {},
    setTimeout: () => 1,
    clearTimeout: () => {}
  };
  sandbox.window = sandbox;
  sandbox.window.top = sandbox.window;
  sandbox.window.location = { protocol: 'https:', href: 'https://127.0.0.1:65119/' };

  vm.runInNewContext(injectorSrc, sandbox);

  // Boot zh-CN
  sandbox.window.__AGI18N_BOOT__({
    buildId: 'agi18n-zh-v110',
    locale: 'zh-CN',
    enabled: true,
    customExemptions: [],
    localeOptions: LOCALE_MENU_OPTIONS,
    contextOverrides: zhSpec.contextOverrides,
    patterns: zhSpec.patterns,
    dict: zhDict
  });

  assert.equal(relaunchNotice.nodeValue, '重启 Antigravity 后生效。');
  assert.equal(relaunchFail.nodeValue, '重启 Antigravity Insiders 失败，请手动重启。');
  assert.equal(savedKeyTxt.nodeValue, '已保存尾号为 Ab12 的 Gemini API 密钥');
  assert.equal(relaunchBtnTxt.nodeValue, zhDict.Relaunch);
  assert.equal(relaunchPlainTxt.nodeValue, 'Relaunch');
  assert.equal(resetBtnTxt.nodeValue, zhDict.Reset);
  assert.equal(resetPlainTxt.nodeValue, 'Reset');

  assert.equal(permHeader.nodeValue, zhDict['Allow write access to this path?']);
  assert.equal(permYesOnce.nodeValue, zhDict['Yes, allow this time']);
  assert.equal(noInLabelTxt.nodeValue, zhDict.No);
  assert.equal(noPlainTxt.nodeValue, 'No');
  assert.equal(writeinTextarea.getAttribute('placeholder'), zhDict['(tell the agent what to do instead)']);
  assert.equal(splitOpt1.textContent, '是，且在本对话中始终允许「foo.py」');
  assert.equal(splitOpt2.textContent, '是，在本对话中允许 example.com');
  assert.equal(permMenuDesc.nodeValue, zhDict['Run commands in sandbox; ask before sensitive operations.']);
  assert.equal(fromSettingsTxt.nodeValue, zhDict['From settings']);
  assert.equal(fromWorkflowTxt.nodeValue, '来自工作流：deploy-prod');
  assert.equal(yourSurfaceTxt.nodeValue, zhDict['Your This Computer setting']);
  assert.equal(yourDynSurfaceTxt.nodeValue, '你的Dev Container设置');
  assert.equal(reqPermTxt.nodeValue, '请求权限：在沙箱外运行 npm test');

  assert.equal(redeemedTxt.nodeValue, '已兑换 Weekly Reset！Gemini 4 Pro 额度已恢复至 100%。');
  assert.equal(expiresTxt.nodeValue, 'Monthly Reset · Jan 5 过期（剩余 3 天）');
  assert.equal(bankedAvailTxt.nodeValue, '次可用');
  assert.equal(plainAvailTxt.nodeValue, 'available');
  assert.equal(updateHostTxt.nodeValue, '在 my-server 上更新 Antigravity');
  assert.equal(skipCountTxt.nodeValue, '跳过 (3)');
  assert.equal(showAllCountTxt.nodeValue, '显示全部 (12)');

  // Hot-switch to ja: verify <strong> split permission options re-translate cleanly from original English without stale state
  const jaSpec = getLocaleSpec('ja');
  const jaDict = loadMergedDictionary('ja').merged;
  sandbox.window.__AGI18N_BOOT__({
    buildId: 'agi18n-ja-v110',
    locale: 'ja',
    enabled: true,
    localeOptions: LOCALE_MENU_OPTIONS,
    contextOverrides: jaSpec.contextOverrides,
    patterns: jaSpec.patterns,
    dict: jaDict
  });
  assert.equal(splitOpt1.textContent, 'はい、この会話で常に許可「foo.py」');
  assert.equal(splitOpt2.textContent, 'はい、この会話で許可: example.com');
  assert.equal(bankedAvailTxt.nodeValue, '回利用可能');

  // Hot-switch to ru: verify Latin/Cyrillic inline space preservation across <strong> split nodes
  const ruSpec = getLocaleSpec('ru');
  const ruDict = loadMergedDictionary('ru').merged;
  sandbox.window.__AGI18N_BOOT__({
    buildId: 'agi18n-ru-v110',
    locale: 'ru',
    enabled: true,
    localeOptions: LOCALE_MENU_OPTIONS,
    contextOverrides: ruSpec.contextOverrides,
    patterns: ruSpec.patterns,
    dict: ruDict
  });
  assert.equal(splitOpt1.textContent, 'Да, и всегда разрешать «foo.py» в этом диалоге');
  assert.equal(splitOpt2.textContent, 'Да, разрешить example.com в этом диалоге');
});

test('v1.11.0 Antigravity 2.40.0 & Insiders 20261212 UI strings, dynamic patterns, scope locks & 2.4X badge work end-to-end', () => {
  const badgeSvg = fs.readFileSync(path.join(PROJECT_ROOT, 'docs', 'assets', 'badge-antigravity.svg'), 'utf8');
  assert.ok(badgeSvg.includes('2.4X · IDE · VS Code'), 'Homepage badge SVG must advertise 2.4X');

  const zhSpec = getLocaleSpec('zh-CN');
  const zhDict = loadMergedDictionary('zh-CN').merged;
  for (const key of [
    'Out of quota',
    'About thinking effort',
    'Banked resets vault',
    'Workspace Browser',
    'Shared control',
    'Shared team agent',
    'Ask a side question',
    'Mute Tab',
    'Unmute Tab',
    'Insert emoji',
    'Signed in with Google'
  ]) {
    assert.equal(typeof zhDict[key], 'string', `zh-CN dictionary missing v1.11.0 key: ${key}`);
    assert.ok(zhDict[key].length > 0, `zh-CN dictionary empty v1.11.0 value: ${key}`);
  }

  const vm = { runInNewContext: (code, ctx) => new Function('with(this) { ' + code + ' }').call(ctx) };
  const injectorSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'injector.js'), 'utf8');
  class MockObserver {
    observe() {}
    disconnect() {}
  }

  const mkEl = (tag, attrs = {}, parent = null) => {
    const attrMap = new Map(Object.entries(attrs));
    const el = {
      nodeType: 1,
      tagName: tag.toUpperCase(),
      isConnected: true,
      parentElement: parent,
      childNodes: [],
      children: [],
      get childElementCount() {
        return this.children.length;
      },
      get textContent() {
        return this.childNodes.map((c) => (c.nodeType === 3 ? c.nodeValue : c.textContent)).join('');
      },
      getAttribute: (k) => (attrMap.has(k) ? attrMap.get(k) : null),
      setAttribute: (k, v) => attrMap.set(k, String(v)),
      removeAttribute: (k) => attrMap.delete(k),
      querySelectorAll: () => [],
      closest(sel) {
        let cur = this;
        while (cur) {
          if (sel.includes('button') && cur.tagName === 'BUTTON') return cur;
          cur = cur.parentElement;
        }
        return null;
      }
    };
    if (parent) {
      parent.childNodes.push(el);
      parent.children.push(el);
    }
    return el;
  };
  const mkText = (val, parent) => {
    const tn = { nodeType: 3, nodeValue: val, isConnected: true, parentElement: parent };
    parent.childNodes.push(tn);
    return tn;
  };

  const fakeBody = mkEl('body');
  const quotaResetTxt = mkText('Out of quota · resets in 4h 30m', mkEl('span', {}, fakeBody));
  const modelsForTxt = mkText('Models for Planning', mkEl('span', {}, fakeBody));
  const thinkingForTxt = mkText('Thinking effort for Fast', mkEl('span', {}, fakeBody));
  const invitesTxt = mkText('3 invites', mkEl('span', {}, fakeBody));
  const invitedByTxt = mkText('Invited by @alice', mkEl('span', {}, fakeBody));
  const moveConvTxt = mkText('Move this conversation to "Core App"?', mkEl('span', {}, fakeBody));
  const whereRunsTxt = mkText('Where the agent runs, current: This Computer', mkEl('span', {}, fakeBody));
  const sortActiveTxt = mkText('Sort and filter conversations (2 active)', mkEl('span', {}, fakeBody));
  const subagentsTxt = mkText('3 subagents', mkEl('span', {}, fakeBody));
  const startedSubTxt = mkText('Started 3 subagents', mkEl('span', {}, fakeBody));
  const stepsDoneTxt = mkText('2 of 5 steps done', mkEl('span', {}, fakeBody));
  const muteBtnTxt = mkText('Mute', mkEl('button', {}, fakeBody));
  const mutePlainTxt = mkText('Mute', mkEl('div', {}, fakeBody));
  const rewindBtnTxt = mkText('Rewind', mkEl('button', {}, fakeBody));
  const rewindPlainTxt = mkText('Rewind', mkEl('div', {}, fakeBody));

  const walkNodes = (root, out = []) => {
    for (const c of root.childNodes || []) {
      out.push(c);
      if (c.nodeType === 1) walkNodes(c, out);
    }
    return out;
  };

  const sandbox = {
    window: null,
    document: {
      hidden: false,
      title: 'Antigravity',
      body: fakeBody,
      head: fakeBody,
      getElementById: () => null,
      querySelectorAll: () => [],
      createTreeWalker: (root, what, filter) => {
        const list = walkNodes(root);
        let idx = 0;
        return {
          currentNode: null,
          nextNode() {
            while (idx < list.length) {
              const cand = list[idx++];
              if (cand.nodeType === 1 && !(what & 1)) continue;
              if (cand.nodeType === 3 && !(what & 4)) continue;
              const verdict = filter?.acceptNode ? filter.acceptNode(cand) : 1;
              if (verdict === 1) {
                this.currentNode = cand;
                return cand;
              }
            }
            return null;
          }
        };
      },
      addEventListener() {},
      removeEventListener() {}
    },
    NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1, FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3 },
    MutationObserver: MockObserver,
    WeakMap,
    Set,
    Map,
    requestAnimationFrame: (fn) => {
      fn();
      return 0;
    },
    cancelAnimationFrame: () => {},
    setTimeout: () => 1,
    clearTimeout: () => {}
  };
  sandbox.window = sandbox;
  sandbox.window.top = sandbox.window;
  sandbox.window.location = { protocol: 'https:', href: 'https://127.0.0.1:65119/' };

  vm.runInNewContext(injectorSrc, sandbox);
  sandbox.window.__AGI18N_BOOT__({
    buildId: 'agi18n-zh-v111',
    locale: 'zh-CN',
    enabled: true,
    customExemptions: [],
    localeOptions: LOCALE_MENU_OPTIONS,
    contextOverrides: zhSpec.contextOverrides,
    patterns: zhSpec.patterns,
    dict: zhDict
  });

  assert.equal(quotaResetTxt.nodeValue, '额度已用尽 · 4 小时 30 分钟后重置');
  assert.equal(modelsForTxt.nodeValue, `${zhDict.Planning || 'Planning'} 模式可选模型`);
  assert.equal(thinkingForTxt.nodeValue, `${zhDict.Fast || 'Fast'} 的思考力度`);
  assert.equal(invitesTxt.nodeValue, '3 个邀请');
  assert.equal(invitedByTxt.nodeValue, '由 @alice 邀请');
  assert.equal(moveConvTxt.nodeValue, '将此对话移至「Core App」？');
  assert.equal(whereRunsTxt.nodeValue, `智能体运行位置，当前：${zhDict['This Computer']}`);
  assert.equal(sortActiveTxt.nodeValue, '排序和筛选对话（已启用 2 项）');
  assert.equal(subagentsTxt.nodeValue, '3 个子智能体');
  assert.equal(startedSubTxt.nodeValue, '已启动 3 个子智能体');
  assert.equal(stepsDoneTxt.nodeValue, '已完成 2/5');
  assert.equal(muteBtnTxt.nodeValue, zhDict.Mute);
  assert.equal(mutePlainTxt.nodeValue, 'Mute');
  assert.equal(rewindBtnTxt.nodeValue, zhDict.Rewind);
  assert.equal(rewindPlainTxt.nodeValue, 'Rewind');

  // Hot-switch to Russian to verify 3-way pluralization on v1.11.0 counters
  const ruSpec = getLocaleSpec('ru');
  const ruDict = loadMergedDictionary('ru').merged;
  sandbox.window.__AGI18N_BOOT__({
    buildId: 'agi18n-ru-v111',
    locale: 'ru',
    enabled: true,
    localeOptions: LOCALE_MENU_OPTIONS,
    contextOverrides: ruSpec.contextOverrides,
    patterns: ruSpec.patterns,
    dict: ruDict
  });
  assert.equal(invitesTxt.nodeValue, '3 приглашения');
  assert.equal(subagentsTxt.nodeValue, '3 субагента');
  assert.equal(startedSubTxt.nodeValue, 'Запущено 3 субагента');
});

test('macOS single-instance daemon guards prevent LaunchAgent/detached dual-launch and sweep stale daemons across paths', () => {
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'agi18n-mac-lock-'));
  try {
    // 1. macOS lock path resolves consistently to ~/Library/Caches when present, immune to terminal vs launchd $TMPDIR drift
    const cachesDir = path.join(tmpHome, 'Library', 'Caches');
    fs.mkdirSync(cachesDir, { recursive: true });
    const macLockA = resolveDefaultPidLockFile({ platform: 'darwin', homeDir: tmpHome, tmpDir: '/var/folders/aa/bb/T' });
    const macLockB = resolveDefaultPidLockFile({ platform: 'darwin', homeDir: tmpHome, tmpDir: '/tmp' });
    assert.equal(macLockA, path.join(cachesDir, 'antigravity-langpack-daemon.pid'));
    assert.equal(macLockB, macLockA);

    // 2. Cross-directory daemon scanner finds multiple stale langpack daemons while ignoring unrelated projects and self
    const psSample = [
      '  101 /opt/homebrew/bin/node --disable-warning=ExperimentalWarning /Users/dev/.antigravity-langpack/src/daemon.mjs',
      '  202 /usr/local/bin/node /Users/dev/Downloads/antigravity-langpack/src/daemon.mjs',
      '  303 /opt/homebrew/bin/node /Users/dev/my-other-app/src/daemon.mjs',
      '  404 /opt/homebrew/bin/node --disable-warning=ExperimentalWarning /Users/dev/Desktop/antigravity-langpack-old/src/daemon.mjs',
      '  505 /Applications/Antigravity.app/Contents/MacOS/Antigravity --remote-debugging-port=0'
    ].join('\n');
    assert.equal(isLangpackDaemonCommandLine('/opt/homebrew/bin/node /Users/dev/my-other-app/src/daemon.mjs', { projectRoot: '/Users/dev/.antigravity-langpack' }), false);
    assert.deepEqual(
      parsePosixDaemonPids(psSample, { excludePid: 101, projectRoot: '/Users/dev/.antigravity-langpack' }),
      [202, 404]
    );

    // 3. stopBackgroundDaemon sweeps both lock-file PID and every stale cross-directory daemon without touching excludePid
    const tmpLock = path.join(tmpHome, 'test.pid');
    fs.writeFileSync(tmpLock, '101', 'utf8');
    const killed = [];
    const stopped = stopBackgroundDaemon({
      lockFile: tmpLock,
      scanAll: true,
      excludePid: 999,
      probeFn: (p) => p === 101,
      listPidsFn: () => [202, 404, 999],
      killFn: (p) => killed.push(p)
    });
    assert.equal(stopped, 101);
    assert.deepEqual(killed.sort((a, b) => a - b), [101, 202, 404]);
    assert.equal(fs.existsSync(tmpLock), false);

    // 4. On macOS/Linux, startManagedOrDetachedDaemon reuses LaunchAgent/systemd PID instead of spawning a second orphan daemon
    let fallbackCalls = 0;
    const managedPid = startManagedOrDetachedDaemon({
      autostartTarget: '/Users/dev/Library/LaunchAgents/io.github.antigravity-langpack.daemon.plist',
      platform: 'darwin',
      waitFn: () => 7788,
      fallbackStartFn: () => {
        fallbackCalls += 1;
        return 9999;
      }
    });
    assert.equal(managedPid, 7788);
    assert.equal(fallbackCalls, 0);

    // Fallback activates cleanly when LaunchAgent/systemd did not spawn (e.g. sandboxed CI) or on Windows
    const fallbackMacPid = startManagedOrDetachedDaemon({
      autostartTarget: '/Users/dev/Library/LaunchAgents/io.github.antigravity-langpack.daemon.plist',
      platform: 'darwin',
      waitFn: () => 0,
      fallbackStartFn: () => {
        fallbackCalls += 1;
        return 8899;
      }
    });
    assert.equal(fallbackMacPid, 8899);
    assert.equal(fallbackCalls, 1);

    const winPid = startManagedOrDetachedDaemon({
      autostartTarget: 'C:\\Users\\dev\\Startup\\Antigravity-langpack.lnk',
      platform: 'win32',
      waitFn: () => 7788,
      fallbackStartFn: () => {
        fallbackCalls += 1;
        return 6677;
      }
    });
    assert.equal(winPid, 6677);
    assert.equal(fallbackCalls, 2);
  } finally {
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});

test('MutationObserver translates small live updates synchronously before paint while deferring large subtrees to rAF', async () => {
  const vm = await import('node:vm');
  const injectorSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'injector.js'), 'utf8');
  const zhSpec = getLocaleSpec('zh-CN');
  const zhDict = loadMergedDictionary('zh-CN').merged;

  const makeEl = (tag = 'div', children = []) => {
    const el = {
      nodeType: 1,
      tagName: tag.toUpperCase(),
      isConnected: true,
      parentElement: null,
      childNodes: [],
      get childElementCount() {
        return this.childNodes.filter((c) => c.nodeType === 1).length;
      },
      get textContent() {
        return this.childNodes.map((c) => (c.nodeType === 3 ? c.nodeValue : c.textContent)).join('');
      },
      closest() {
        return null;
      },
      getAttribute() {
        return null;
      },
      setAttribute() {},
      removeAttribute() {},
      querySelectorAll() {
        return [];
      }
    };
    for (const c of children) {
      c.parentElement = el;
      el.childNodes.push(c);
    }
    return el;
  };
  const makeText = (val) => ({ nodeType: 3, nodeValue: val, isConnected: true, parentElement: null });

  const timerText = makeText('Running for 11s');
  const timerSpan = makeEl('span', [timerText]);
  const rootBody = makeEl('body', [timerSpan]);

  let observerCb = null;
  let takeRecordsCalls = 0;
  class DeferredMockObserver {
    constructor(cb) {
      observerCb = cb;
    }
    observe() {}
    disconnect() {}
    takeRecords() {
      takeRecordsCalls += 1;
      return [];
    }
  }

  const pendingRafs = [];
  const sandbox = {
    console,
    document: {
      body: rootBody,
      head: { appendChild() {} },
      hidden: false,
      title: 'Antigravity',
      getElementById: () => null,
      querySelectorAll: () => [],
      createTreeWalker(root, what, filter) {
        const list = [];
        const walk = (node) => {
          for (const c of node.childNodes || []) {
            list.push(c);
            if (c.nodeType === 1) walk(c);
          }
        };
        walk(root);
        let idx = 0;
        return {
          currentNode: null,
          nextNode() {
            while (idx < list.length) {
              const cand = list[idx++];
              if (cand.nodeType === 1 && !(what & 1)) continue;
              if (cand.nodeType === 3 && !(what & 4)) continue;
              const verdict = filter?.acceptNode ? filter.acceptNode(cand) : 1;
              if (verdict === 1) {
                this.currentNode = cand;
                return cand;
              }
            }
            return null;
          }
        };
      },
      addEventListener() {},
      removeEventListener() {}
    },
    NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1, FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3 },
    MutationObserver: DeferredMockObserver,
    WeakMap,
    Set,
    Map,
    requestAnimationFrame: (fn) => {
      pendingRafs.push(fn);
      return pendingRafs.length;
    },
    cancelAnimationFrame: () => {},
    setTimeout: () => 1,
    clearTimeout: () => {}
  };
  sandbox.window = sandbox;
  sandbox.window.top = sandbox.window;
  sandbox.window.location = { protocol: 'https:', href: 'https://127.0.0.1:65120/' };

  vm.runInNewContext(injectorSrc, sandbox);
  sandbox.window.__AGI18N_BOOT__({
    buildId: 'agi18n-zh-sync-flush',
    locale: 'zh-CN',
    enabled: true,
    localeOptions: LOCALE_MENU_OPTIONS,
    contextOverrides: zhSpec.contextOverrides,
    patterns: zhSpec.patterns,
    dict: zhDict
  });
  assert.equal(timerText.nodeValue, '已运行 11 秒');

  // 1. Live characterData tick must localize synchronously BEFORE rAF runs (0-frame flicker) and drain takeRecords()
  timerText.nodeValue = 'Running for 12s';
  observerCb([{ type: 'characterData', target: timerText }]);
  assert.equal(timerText.nodeValue, '已运行 12 秒', 'Live timer tick must localize before next animation frame');
  assert.equal(pendingRafs.length, 0, 'Pure characterData sync flush should not schedule redundant rAF');
  assert.ok(takeRecordsCalls >= 1, 'observer.takeRecords() must consume self-written text mutations');

  // 2. Small newly mounted badge must also localize synchronously before rAF paints
  const badgeText = makeText('Thinking');
  const badgeEl = makeEl('span', [badgeText]);
  badgeEl.parentElement = rootBody;
  rootBody.childNodes.push(badgeEl);
  observerCb([{ type: 'childList', addedNodes: [badgeEl] }]);
  assert.equal(badgeText.nodeValue, zhDict.Thinking, 'Small added UI badge must localize before next paint');
  while (pendingRafs.length > 0) pendingRafs.shift()();

  // 3. Large subtree (>24 nodes) must defer to rAF instead of blocking the MutationObserver microtask
  const bigChildren = [];
  for (let i = 0; i < 30; i++) {
    bigChildren.push(makeEl('span', [makeText('Settings')]));
  }
  const bigContainer = makeEl('div', bigChildren);
  bigContainer.parentElement = rootBody;
  rootBody.childNodes.push(bigContainer);
  observerCb([{ type: 'childList', addedNodes: [bigContainer] }]);
  assert.equal(bigChildren[0].childNodes[0].nodeValue, 'Settings', 'Large subtree should defer to rAF batching');
  assert.ok(pendingRafs.length >= 1, 'Large subtree must schedule rAF flush');
  while (pendingRafs.length > 0) pendingRafs.shift()();
  assert.equal(bigChildren[0].childNodes[0].nodeValue, zhDict.Settings, 'Deferred large subtree must localize on rAF');
});

test('v1.12.0 Antigravity 2.42.0 & Insiders 20261217 UI strings, dynamic patterns & scope locks work end-to-end', () => {
  const zhSpec = getLocaleSpec('zh-CN');
  const zhDict = loadMergedDictionary('zh-CN').merged;
  for (const key of [
    'Preferences',
    'Agent',
    'Permissions & domains',
    'Settings → Permissions',
    'Open automation',
    'Add a page element to chat',
    'Select element',
    'Review Changes',
    'Native audio dictation',
    'Pair a new device',
    'Stop & send',
    'Fork in New Sandbox',
    'All plugins updated',
    'Display language for the application interface'
  ]) {
    assert.equal(typeof zhDict[key], 'string', `zh-CN dictionary missing v1.12.0 key: ${key}`);
    assert.ok(zhDict[key].length > 0, `zh-CN dictionary empty v1.12.0 value: ${key}`);
  }

  const vm = { runInNewContext: (code, ctx) => new Function('with(this) { ' + code + ' }').call(ctx) };
  const injectorSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'injector.js'), 'utf8');
  class MockObserver {
    observe() {}
    disconnect() {}
  }

  const mkEl = (tag, attrs = {}, parent = null) => {
    const attrMap = new Map(Object.entries(attrs));
    const el = {
      nodeType: 1,
      tagName: tag.toUpperCase(),
      isConnected: true,
      parentElement: parent,
      childNodes: [],
      children: [],
      get childElementCount() {
        return this.children.length;
      },
      get textContent() {
        return this.childNodes.map((c) => (c.nodeType === 3 ? c.nodeValue : c.textContent)).join('');
      },
      getAttribute: (k) => (attrMap.has(k) ? attrMap.get(k) : null),
      setAttribute: (k, v) => attrMap.set(k, String(v)),
      removeAttribute: (k) => attrMap.delete(k),
      querySelectorAll: () => [],
      closest(sel) {
        let cur = this;
        while (cur) {
          if (sel.includes('button') && cur.tagName === 'BUTTON') return cur;
          cur = cur.parentElement;
        }
        return null;
      }
    };
    if (parent) {
      parent.childNodes.push(el);
      parent.children.push(el);
    }
    return el;
  };
  const mkText = (val, parent) => {
    const tn = { nodeType: 3, nodeValue: val, isConnected: true, parentElement: parent };
    parent.childNodes.push(tn);
    return tn;
  };

  const fakeBody = mkEl('body');
  const zoomTxt = mkText('Zoom 150%, reset to fit', mkEl('span', {}, fakeBody));
  const autoDetailTxt = mkText('Open Daily Digest automation details', mkEl('span', {}, fakeBody));
  const pluginUpdTxt = mkText('3 plugin updates available', mkEl('span', {}, fakeBody));
  const autoUpdSetupTxt = mkText('4 auto-updated · 1 needs setup', mkEl('span', {}, fakeBody));
  const updatedPausedTxt = mkText('Updated 2 plugins; 1 paused to review changes', mkEl('span', {}, fakeBody));
  const remoteActiveTxt = mkText('Remote active (2)', mkEl('span', {}, fakeBody));
  const remoteDevTxt = mkText('3 remote devices connected to this computer.', mkEl('span', {}, fakeBody));
  const connectedAgoTxt = mkText('Connected 5 mins ago', mkEl('span', {}, fakeBody));
  const allowForTxt = mkText('Allow for 15 minutes', mkEl('span', {}, fakeBody));
  const searchingDomTxt = mkText('Searching github.com for "antigravity"', mkEl('span', {}, fakeBody));
  const priceTxt = mkText('Cache: $0.15 / 1M tokens', mkEl('span', {}, fakeBody));
  const computerThinkTxt = mkText('Using computer · Thinking (12s)…', mkEl('span', {}, fakeBody));
  const unpairBtnTxt = mkText('Unpair', mkEl('button', {}, fakeBody));
  const unpairPlainTxt = mkText('Unpair', mkEl('div', {}, fakeBody));
  const purchaseBtnTxt = mkText('Purchase', mkEl('button', {}, fakeBody));
  const purchasePlainTxt = mkText('Purchase', mkEl('div', {}, fakeBody));

  const walkNodes = (root, out = []) => {
    for (const c of root.childNodes || []) {
      out.push(c);
      if (c.nodeType === 1) walkNodes(c, out);
    }
    return out;
  };

  const sandbox = {
    window: null,
    document: {
      hidden: false,
      title: 'Antigravity',
      body: fakeBody,
      head: fakeBody,
      getElementById: () => null,
      querySelectorAll: () => [],
      createTreeWalker: (root, what, filter) => {
        const list = walkNodes(root);
        let idx = 0;
        return {
          currentNode: null,
          nextNode() {
            while (idx < list.length) {
              const cand = list[idx++];
              if (cand.nodeType === 1 && !(what & 1)) continue;
              if (cand.nodeType === 3 && !(what & 4)) continue;
              const verdict = filter?.acceptNode ? filter.acceptNode(cand) : 1;
              if (verdict === 1) {
                this.currentNode = cand;
                return cand;
              }
            }
            return null;
          }
        };
      },
      addEventListener() {},
      removeEventListener() {}
    },
    NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1, FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3 },
    MutationObserver: MockObserver,
    WeakMap,
    Set,
    Map,
    requestAnimationFrame: (fn) => {
      fn();
      return 0;
    },
    cancelAnimationFrame: () => {},
    setTimeout: () => 1,
    clearTimeout: () => {}
  };
  sandbox.window = sandbox;
  sandbox.window.top = sandbox.window;
  sandbox.window.location = { protocol: 'https:', href: 'https://127.0.0.1:65121/' };

  vm.runInNewContext(injectorSrc, sandbox);
  sandbox.window.__AGI18N_BOOT__({
    buildId: 'agi18n-zh-v112',
    locale: 'zh-CN',
    enabled: true,
    customExemptions: [],
    localeOptions: LOCALE_MENU_OPTIONS,
    contextOverrides: zhSpec.contextOverrides,
    patterns: zhSpec.patterns,
    dict: zhDict
  });

  assert.equal(zoomTxt.nodeValue, '缩放 150%，重置为适应窗口');
  assert.equal(autoDetailTxt.nodeValue, '打开「Daily Digest」自动化详情');
  assert.equal(pluginUpdTxt.nodeValue, '3 个插件有可用更新');
  assert.equal(autoUpdSetupTxt.nodeValue, '4 个已自动更新 · 1 个待配置');
  assert.equal(updatedPausedTxt.nodeValue, '已更新 2 个插件；1 个已暂停待审查变更');
  assert.equal(remoteActiveTxt.nodeValue, '远程连接中（2）');
  assert.equal(remoteDevTxt.nodeValue, '已有 3 台远程设备连接到此电脑。');
  assert.equal(connectedAgoTxt.nodeValue, '连接于 5 分钟前');
  assert.equal(allowForTxt.nodeValue, '允许 15 分钟');
  assert.equal(searchingDomTxt.nodeValue, '正在 github.com 中搜索「antigravity」');
  assert.equal(priceTxt.nodeValue, `${zhDict.Cache}：$0.15 / 百万 Token`);
  assert.equal(computerThinkTxt.nodeValue, '正在操作电脑 · 思考中（12 秒）…');
  assert.equal(unpairBtnTxt.nodeValue, zhDict.Unpair);
  assert.equal(unpairPlainTxt.nodeValue, 'Unpair');
  assert.equal(purchaseBtnTxt.nodeValue, zhDict.Purchase);
  assert.equal(purchasePlainTxt.nodeValue, 'Purchase');

  // Hot-switch to Russian to verify 3-way Slavic pluralization on v1.12.0 counters
  const ruSpec = getLocaleSpec('ru');
  const ruDict = loadMergedDictionary('ru').merged;
  sandbox.window.__AGI18N_BOOT__({
    buildId: 'agi18n-ru-v112',
    locale: 'ru',
    enabled: true,
    localeOptions: LOCALE_MENU_OPTIONS,
    contextOverrides: ruSpec.contextOverrides,
    patterns: ruSpec.patterns,
    dict: ruDict
  });
  assert.equal(pluginUpdTxt.nodeValue, 'Доступно 3 обновления плагинов');
  assert.equal(remoteDevTxt.nodeValue, 'К этому компьютеру подключено 3 удалённых устройства.');
});

test('v1.13.0 5,000+ entries milestone across all 15 locales & extended control scope locks work end-to-end', () => {
  const zhDict = loadMergedDictionary('zh-CN').merged;
  assert.ok(Object.keys(zhDict).length >= 5200, `Expected >= 5200 zh-CN entries, got ${Object.keys(zhDict).length}`);

  for (const code of Object.keys(SUPPORTED_LOCALES)) {
    const d = loadMergedDictionary(code).merged;
    assert.equal(Object.keys(d).length, Object.keys(zhDict).length, `${code} dict count must match zh-CN`);
  }

  for (const key of [
    '5-hour usage limit reached',
    'AI coding agents are known to have certain security risks, including autonomous code execution, data exfiltration, prompt injection and supply chain risks. Ensure that you monitor and verify all actions taken by the agent.',
    'Confirm sensitive action',
    'DevTools port is still closed. Please make sure Chrome is running with remote debugging enabled.',
    'Playback speed (< / >)',
    'Requesting a one-time administrator (UAC) elevation',
    'Steer while it works…',
    'Trust folders in this project?',
    'You have a banked reset — use it now to restore 100%.'
  ]) {
    assert.equal(typeof zhDict[key], 'string', `zh-CN missing v1.13.0 key: ${key}`);
    assert.ok(zhDict[key].length > 0 && !/[<>]/.test(zhDict[key]), `Invalid zh-CN value for ${key}`);
  }

  const vm = { runInNewContext: (code, ctx) => new Function('with(this) { ' + code + ' }').call(ctx) };
  const injectorSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'injector.js'), 'utf8');
  class MockObserver {
    observe() {}
    disconnect() {}
  }

  const mkEl = (tag, attrs = {}, parent = null) => {
    const attrMap = new Map(Object.entries(attrs));
    const el = {
      nodeType: 1,
      tagName: tag.toUpperCase(),
      isConnected: true,
      parentElement: parent,
      childNodes: [],
      children: [],
      get childElementCount() {
        return this.children.length;
      },
      get textContent() {
        return this.childNodes.map((c) => (c.nodeType === 3 ? c.nodeValue : c.textContent)).join('');
      },
      getAttribute: (k) => (attrMap.has(k) ? attrMap.get(k) : null),
      setAttribute: (k, v) => attrMap.set(k, String(v)),
      removeAttribute: (k) => attrMap.delete(k),
      querySelectorAll: () => [],
      closest(sel) {
        let cur = this;
        while (cur) {
          if (sel.includes('button') && cur.tagName === 'BUTTON') return cur;
          cur = cur.parentElement;
        }
        return null;
      }
    };
    if (parent) {
      parent.childNodes.push(el);
      parent.children.push(el);
    }
    return el;
  };
  const mkText = (val, parent) => {
    const tn = { nodeType: 3, nodeValue: val, isConnected: true, parentElement: parent };
    parent.childNodes.push(tn);
    return tn;
  };

  const fakeBody = mkEl('body');
  const acceptBtnTxt = mkText('Accept', mkEl('button', {}, fakeBody));
  const acceptPlainTxt = mkText('Accept', mkEl('div', {}, fakeBody));
  const stageBtnTxt = mkText('Stage', mkEl('button', {}, fakeBody));
  const stagePlainTxt = mkText('Stage', mkEl('div', {}, fakeBody));
  const updateBtnTxt = mkText('Update', mkEl('button', {}, fakeBody));
  const updatePlainTxt = mkText('Update', mkEl('div', {}, fakeBody));

  const walkNodes = (root, out = []) => {
    for (const c of root.childNodes || []) {
      out.push(c);
      if (c.nodeType === 1) walkNodes(c, out);
    }
    return out;
  };

  const sandbox = {
    window: null,
    document: {
      hidden: false,
      title: 'Antigravity',
      body: fakeBody,
      head: fakeBody,
      getElementById: () => null,
      querySelectorAll: () => [],
      createTreeWalker: (root, what, filter) => {
        const list = walkNodes(root);
        let idx = 0;
        return {
          currentNode: null,
          nextNode() {
            while (idx < list.length) {
              const cand = list[idx++];
              if (cand.nodeType === 1 && !(what & 1)) continue;
              if (cand.nodeType === 3 && !(what & 4)) continue;
              const verdict = filter?.acceptNode ? filter.acceptNode(cand) : 1;
              if (verdict === 1) {
                this.currentNode = cand;
                return cand;
              }
            }
            return null;
          }
        };
      },
      addEventListener() {},
      removeEventListener() {}
    },
    NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1, FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3 },
    MutationObserver: MockObserver,
    WeakMap,
    Set,
    Map,
    requestAnimationFrame: (fn) => {
      fn();
      return 0;
    },
    cancelAnimationFrame: () => {},
    setTimeout: () => 1,
    clearTimeout: () => {}
  };
  sandbox.window = sandbox;
  sandbox.window.top = sandbox.window;
  sandbox.window.location = { protocol: 'https:', href: 'https://127.0.0.1:65122/' };

  const zhSpec = getLocaleSpec('zh-CN');
  vm.runInNewContext(injectorSrc, sandbox);
  sandbox.window.__AGI18N_BOOT__({
    buildId: 'agi18n-zh-v113',
    locale: 'zh-CN',
    enabled: true,
    customExemptions: [],
    localeOptions: LOCALE_MENU_OPTIONS,
    contextOverrides: zhSpec.contextOverrides,
    patterns: zhSpec.patterns,
    dict: zhDict
  });

  assert.equal(acceptBtnTxt.nodeValue, zhDict.Accept);
  assert.equal(acceptPlainTxt.nodeValue, 'Accept');
  assert.equal(stageBtnTxt.nodeValue, zhDict.Stage);
  assert.equal(stagePlainTxt.nodeValue, 'Stage');
  assert.equal(updateBtnTxt.nodeValue, zhDict.Update);
  assert.equal(updatePlainTxt.nodeValue, 'Update');
});

test('v1.14.0 Antigravity 2.43.0 & Insiders 20261223 UI strings, quota refresh templates, onboarding & scope locks work end-to-end', () => {
  const zhSpec = getLocaleSpec('zh-CN');
  const zhDict = loadMergedDictionary('zh-CN').merged;
  assert.ok(Object.keys(zhDict).length >= 5529, `Expected >= 5529 zh-CN entries, got ${Object.keys(zhDict).length}`);

  for (const key of [
    'Before you get started',
    'Know the security risks',
    'Response Language',
    'Build Rhythm',
    'Share Activity',
    'Saved memories',
    'Add a marketplace',
    'Remote Computer Permissions',
    'Holiday reset gift',
    'Request upgrade',
    'New Custom Workspace'
  ]) {
    assert.equal(typeof zhDict[key], 'string', `zh-CN dictionary missing v1.14.0 key: ${key}`);
    assert.ok(zhDict[key].length > 0, `zh-CN dictionary empty v1.14.0 value: ${key}`);
  }

  const vm = { runInNewContext: (code, ctx) => new Function('with(this) { ' + code + ' }').call(ctx) };
  const injectorSrc = fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'injector.js'), 'utf8');
  class MockObserver {
    observe() {}
    disconnect() {}
  }

  const mkEl = (tag, attrs = {}, parent = null) => {
    const attrMap = new Map(Object.entries(attrs));
    const el = {
      nodeType: 1,
      tagName: tag.toUpperCase(),
      isConnected: true,
      parentElement: parent,
      childNodes: [],
      children: [],
      get childElementCount() {
        return this.children.length;
      },
      get textContent() {
        return this.childNodes.map((c) => (c.nodeType === 3 ? c.nodeValue : c.textContent)).join('');
      },
      getAttribute: (k) => (attrMap.has(k) ? attrMap.get(k) : null),
      setAttribute: (k, v) => attrMap.set(k, String(v)),
      removeAttribute: (k) => attrMap.delete(k),
      querySelectorAll: () => [],
      closest(sel) {
        let cur = this;
        while (cur) {
          if (sel.includes('button') && cur.tagName === 'BUTTON') return cur;
          cur = cur.parentElement;
        }
        return null;
      }
    };
    if (parent) {
      parent.childNodes.push(el);
      parent.children.push(el);
    }
    return el;
  };
  const mkText = (val, parent) => {
    const tn = { nodeType: 3, nodeValue: val, isConnected: true, parentElement: parent };
    parent.childNodes.push(tn);
    return tn;
  };

  const fakeBody = mkEl('body');
  const hit5hTxt = mkText('You have hit your 5-hour limit, it will refresh in 2h 15m', mkEl('span', {}, fakeBody));
  const hit5hNaTxt = mkText(
    'You have hit your 5-hour limit, so the weekly limit does not currently apply. Your 5-hour limit will refresh in 3h',
    mkEl('span', {}, fakeBody)
  );
  const hitWeeklyTxt = mkText('You have hit your weekly limit, it refreshes in 4d', mkEl('span', {}, fakeBody));
  const dailyTxt = mkText('Your daily limit refreshes in 6h', mkEl('span', {}, fakeBody));
  const agentsActTxt = mkText(
    'Agents in Antigravity can act and make changes on your behalf. Review and verify their actions before relying on the results.',
    mkEl('span', {}, fakeBody)
  );
  const bundleDiffTxt = mkText('Update (+2, -1)', mkEl('button', {}, fakeBody));
  const updVerTxt = mkText('Update to v2.1.0', mkEl('button', {}, fakeBody));
  const branchGoneTxt = mkText('Branch feat/demo no longer exists', mkEl('span', {}, fakeBody));
  const blockedDlTxt = mkText('The browser blocked the download of report.pdf', mkEl('span', {}, fakeBody));
  const archiveProjTxt = mkText('Archive Project', mkEl('button', {}, fakeBody));
  const revertBtnTxt = mkText('Revert', mkEl('button', {}, fakeBody));
  const revertPlainTxt = mkText('Revert', mkEl('div', {}, fakeBody));
  const finishBtnTxt = mkText('Finish', mkEl('button', {}, fakeBody));
  const finishPlainTxt = mkText('Finish', mkEl('div', {}, fakeBody));

  const walkNodes = (root, out = []) => {
    for (const c of root.childNodes || []) {
      out.push(c);
      if (c.nodeType === 1) walkNodes(c, out);
    }
    return out;
  };

  const sandbox = {
    window: null,
    document: {
      hidden: false,
      title: 'Antigravity',
      body: fakeBody,
      head: fakeBody,
      getElementById: () => null,
      querySelectorAll: () => [],
      createTreeWalker: (root, what, filter) => {
        const list = walkNodes(root);
        let idx = 0;
        return {
          currentNode: null,
          nextNode() {
            while (idx < list.length) {
              const cand = list[idx++];
              if (cand.nodeType === 1 && !(what & 1)) continue;
              if (cand.nodeType === 3 && !(what & 4)) continue;
              const verdict = filter?.acceptNode ? filter.acceptNode(cand) : 1;
              if (verdict === 1) {
                this.currentNode = cand;
                return cand;
              }
            }
            return null;
          }
        };
      },
      addEventListener() {},
      removeEventListener() {}
    },
    NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1, FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3 },
    MutationObserver: MockObserver,
    WeakMap,
    Set,
    Map,
    requestAnimationFrame: (fn) => {
      fn();
      return 0;
    },
    cancelAnimationFrame: () => {},
    setTimeout: () => 1,
    clearTimeout: () => {}
  };
  sandbox.window = sandbox;
  sandbox.window.top = sandbox.window;
  sandbox.window.location = { protocol: 'https:', href: 'https://127.0.0.1:65123/' };

  vm.runInNewContext(injectorSrc, sandbox);
  sandbox.window.__AGI18N_BOOT__({
    buildId: 'agi18n-zh-v114',
    locale: 'zh-CN',
    enabled: true,
    customExemptions: [],
    localeOptions: LOCALE_MENU_OPTIONS,
    contextOverrides: zhSpec.contextOverrides,
    patterns: zhSpec.patterns,
    dict: zhDict
  });

  assert.equal(hit5hTxt.nodeValue, '你已用完 5 小时额度，将在 2 小时 15 分钟后刷新');
  assert.equal(hit5hNaTxt.nodeValue, '你已用完 5 小时额度，因此当前不适用周额度限制。你的 5 小时额度将在 3 小时后刷新');
  assert.equal(hitWeeklyTxt.nodeValue, '你已用完本周额度，将在 4 天后刷新');
  assert.equal(dailyTxt.nodeValue, '你的每日额度将在 6 小时后刷新');
  assert.equal(agentsActTxt.nodeValue, 'Antigravity 中的智能体可以代表你执行操作并进行更改。在依赖结果之前，请先审查并核实其操作。');
  assert.equal(bundleDiffTxt.nodeValue, '更新 (+2, -1)');
  assert.equal(updVerTxt.nodeValue, '更新至 v2.1.0');
  assert.equal(branchGoneTxt.nodeValue, '分支 feat/demo 已不存在');
  assert.equal(blockedDlTxt.nodeValue, '浏览器已阻止下载 report.pdf');
  assert.equal(archiveProjTxt.nodeValue, `归档${zhDict.Project}`);
  assert.equal(revertBtnTxt.nodeValue, zhDict.Revert);
  assert.equal(revertPlainTxt.nodeValue, 'Revert');
  assert.equal(finishBtnTxt.nodeValue, zhDict.Finish);
  assert.equal(finishPlainTxt.nodeValue, 'Finish');
});
