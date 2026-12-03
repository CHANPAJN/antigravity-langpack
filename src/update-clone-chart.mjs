#!/usr/bin/env node
/**
 * src/update-clone-chart.mjs — Zero-dependency GitHub unique clone ledger & monotone SVG line chart generator.
 * Preserves historical daily clone records beyond GitHub's 14-day rolling API window.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { PROJECT_ROOT } from './paths.mjs';

const REPO_SLUG = 'CHANPAJN/antigravity-langpack';
const ASSETS_DIR = path.join(PROJECT_ROOT, 'docs', 'assets');
const HISTORY_JSON_PATH = path.join(ASSETS_DIR, 'clone-history.json');
const CHART_SVG_PATH = path.join(ASSETS_DIR, 'clone-history.svg');
const BADGE_SVG_PATH = path.join(ASSETS_DIR, 'badge-clones.svg');
const RAW_ASSETS_BASE = `https://raw.githubusercontent.com/${REPO_SLUG}/main/docs/assets`;
const README_FILES = [
  'README.md',
  'docs/README.zh-CN.md',
  'docs/README.zh-TW.md',
  'docs/README.ja.md',
  'docs/README.ko.md',
  'docs/README.ru.md'
];

function resolveGhExecutable() {
  if (process.env.GH_BIN && fs.existsSync(process.env.GH_BIN)) {
    return process.env.GH_BIN;
  }
  return 'gh';
}

function fetchGitHubClonesTraffic() {
  const ghBin = resolveGhExecutable();
  const isCmd = process.platform === 'win32' && /\.(?:cmd|bat)$/i.test(ghBin);
  const run = isCmd
    ? spawnSync(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', `""${ghBin}" api repos/${REPO_SLUG}/traffic/clones"`], {
        encoding: 'utf8',
        windowsHide: true,
        windowsVerbatimArguments: true,
        timeout: 15000
      })
    : spawnSync(ghBin, ['api', `repos/${REPO_SLUG}/traffic/clones`], {
        encoding: 'utf8',
        windowsHide: true,
        timeout: 15000
      });

  if (run.status !== 0 || !run.stdout) {
    throw new Error(`Failed to query GitHub traffic/clones API: ${run.stderr || 'empty response'}`);
  }
  return JSON.parse(run.stdout.trim());
}

function formatNum(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function formatAxisTick(n) {
  if (n === 0) return '0';
  if (n >= 1000) {
    const k = n / 1000;
    return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
  }
  return String(n);
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatShortDate(isoDate) {
  const [y, m, d] = String(isoDate).split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return `${MONTHS_SHORT[m - 1]} ${d}`;
}

/**
 * Merges live 14-day GitHub traffic payload into persistent daily history.
 */
export function mergeCloneTrafficHistory(existingData, apiPayload) {
  const prevDaysMap = new Map();
  if (existingData && Array.isArray(existingData.days)) {
    for (const item of existingData.days) {
      if (item && item.date) prevDaysMap.set(item.date, { ...item });
    }
  }

  const incoming = Array.isArray(apiPayload?.clones) ? apiPayload.clones : [];
  const activeIncoming = [];
  for (const row of incoming) {
    const date = String(row.timestamp || '').slice(0, 10);
    if (!date) continue;
    const clones = Math.max(0, Number(row.count) || 0);
    const uniques = Math.max(0, Number(row.uniques) || 0);
    activeIncoming.push({ date, clones, uniques });
  }
  activeIncoming.sort((a, b) => a.date.localeCompare(b.date));

  // Find the first non-zero launch date so we keep exactly 1 zero anchor day right before launch
  let firstActiveIdx = activeIncoming.findIndex((r) => r.clones > 0 || r.uniques > 0);
  if (firstActiveIdx === -1) firstActiveIdx = 0;
  const startIdx = Math.max(0, firstActiveIdx - 1);

  for (let i = startIdx; i < activeIncoming.length; i++) {
    const r = activeIncoming[i];
    const old = prevDaysMap.get(r.date);
    prevDaysMap.set(r.date, {
      date: r.date,
      clones: Math.max(old?.clones || 0, r.clones),
      uniques: Math.max(old?.uniques || 0, r.uniques)
    });
  }

  const sortedDates = Array.from(prevDaysMap.keys()).sort();
  // Trim leading all-zero days except the single anchor day right before first activity
  let firstNonZero = sortedDates.findIndex((d) => {
    const it = prevDaysMap.get(d);
    return it.clones > 0 || it.uniques > 0;
  });
  const trimmedDates = firstNonZero > 1 ? sortedDates.slice(firstNonZero - 1) : sortedDates;

  const windowDatesSet = new Set(activeIncoming.map((r) => r.date));
  const allDaysInSingleWindow = trimmedDates.every((d) => windowDatesSet.has(d));

  const windowUniques = Math.max(0, Number(apiPayload?.uniques) || 0);
  const sumDailyWindowUniques = activeIncoming.reduce((acc, r) => acc + r.uniques, 0);
  const dedupRatio =
    sumDailyWindowUniques > 0 && windowUniques > 0
      ? Math.min(1, windowUniques / sumDailyWindowUniques)
      : existingData?.dedupRatio || 0.92;

  const days = [];
  let runningClones = 0;

  if (allDaysInSingleWindow && sumDailyWindowUniques > 0 && windowUniques > 0) {
    // Exact calibration: cumulative unique curve lands strictly on GitHub's deduplicated `windowUniques`
    let rawSum = 0;
    for (const d of trimmedDates) {
      const it = prevDaysMap.get(d);
      runningClones += it.clones;
      rawSum += it.uniques;
      const cumUniques = Math.round((rawSum * windowUniques) / sumDailyWindowUniques);
      days.push({
        date: d,
        clones: it.clones,
        uniques: it.uniques,
        cumClones: runningClones,
        cumUniques
      });
    }
  } else {
    // Beyond 14 days: preserve historical cumUniques before the current rolling window and append deduplicated deltas
    let prevCumUniques = 0;
    for (const d of trimmedDates) {
      const it = prevDaysMap.get(d);
      runningClones += it.clones;
      let cumUniques;
      const prevEntry = existingData?.days?.find((x) => x.date === d);
      if (prevEntry && Number.isFinite(prevEntry.cumUniques) && d !== trimmedDates[trimmedDates.length - 1]) {
        cumUniques = Math.max(prevCumUniques, prevEntry.cumUniques);
      } else {
        cumUniques = prevCumUniques + Math.round(it.uniques * dedupRatio);
      }
      prevCumUniques = cumUniques;
      days.push({
        date: d,
        clones: it.clones,
        uniques: it.uniques,
        cumClones: runningClones,
        cumUniques
      });
    }
  }

  const totalUniqueClones = days.length > 0 ? days[days.length - 1].cumUniques : 0;
  const totalClones = days.length > 0 ? days[days.length - 1].cumClones : 0;

  return {
    repo: REPO_SLUG,
    updatedAt: new Date().toISOString().slice(0, 10),
    dedupRatio: Number(dedupRatio.toFixed(4)),
    totalUniqueClones,
    totalClones,
    days
  };
}

/**
 * Builds a smooth monotone cubic SVG path (Fritsch-Carlson) so cumulative curves never overshoot.
 */
function buildMonotonePath(pts) {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  const n = pts.length;
  const dx = [];
  const dy = [];
  const m = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1].x - pts[i].x);
    dy.push(pts[i + 1].y - pts[i].y);
    m.push(dx[i] !== 0 ? dy[i] / dx[i] : 0);
  }

  const tangents = [m[0]];
  for (let i = 1; i < n - 1; i++) {
    if (m[i - 1] * m[i] <= 0) {
      tangents.push(0);
    } else {
      tangents.push((m[i - 1] + m[i]) / 2);
    }
  }
  tangents.push(m[n - 2]);

  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const a = tangents[i] / m[i];
      const b = tangents[i + 1] / m[i];
      const s = a * a + b * b;
      if (s > 9) {
        const t = 3 / Math.sqrt(s);
        tangents[i] = t * a * m[i];
        tangents[i + 1] = t * b * m[i];
      }
    }
  }

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    const cp1x = pts[i].x + h;
    const cp1y = pts[i].y + tangents[i] * h;
    const cp2x = pts[i + 1].x - h;
    const cp2y = pts[i + 1].y - tangents[i + 1] * h;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${pts[i + 1].x.toFixed(1)} ${pts[i + 1].y.toFixed(1)}`;
  }
  return d;
}

export function renderCloneHistorySvg(ledger) {
  const W = 880;
  const H = 320;
  const padL = 62;
  const padR = 36;
  const padT = 84;
  const padB = 48;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const days = Array.isArray(ledger.days) && ledger.days.length > 0 ? ledger.days : [{ date: '2026-11-23', cumUniques: 0 }];
  const maxValRaw = Math.max(100, days[days.length - 1].cumUniques);
  // Reserve ~12% top headroom so the curve peaks around ~85% plot height
  const rawStep = (maxValRaw * 1.12) / 4;
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / mag;
  const niceStepFactor =
    norm <= 1 ? 1 : norm <= 1.25 ? 1.25 : norm <= 1.5 ? 1.5 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 3 ? 3 : norm <= 4 ? 4 : norm <= 5 ? 5 : norm <= 6 ? 6 : norm <= 7 ? 7 : norm <= 8 ? 8 : 10;
  const stepVal = niceStepFactor * mag;
  const yMax = stepVal * 4;

  const pts = days.map((item, idx) => {
    const ratioX = days.length === 1 ? 0.5 : idx / (days.length - 1);
    const x = padL + ratioX * plotW;
    const y = padT + plotH - (Math.min(yMax, item.cumUniques) / yMax) * plotH;
    return { ...item, x, y };
  });

  const linePath = buildMonotonePath(pts);
  const baseLineY = padT + plotH;
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${baseLineY.toFixed(1)} L ${pts[0].x.toFixed(1)} ${baseLineY.toFixed(1)} Z`;

  // Horizontal grid lines (5 ticks: 0, 1*step, 2*step, 3*step, 4*step)
  const yGridSvg = [];
  for (let i = 0; i <= 4; i++) {
    const v = stepVal * i;
    const gy = padT + plotH - (v / yMax) * plotH;
    const isBase = i === 0;
    yGridSvg.push(
      `  <line x1="${padL}" y1="${gy.toFixed(1)}" x2="${W - padR}" y2="${gy.toFixed(1)}" stroke="${isBase ? '#CBD5E1' : '#EEF2F6'}" stroke-width="1"${isBase ? '' : ' stroke-dasharray="4 4"'} />`,
      `  <text x="${padL - 12}" y="${(gy + 4).toFixed(1)}" text-anchor="end" fill="#64748B" font-size="11.5" style="font-variant-numeric: tabular-nums;">${formatAxisTick(v)}</text>`
    );
  }

  // X-axis date labels (cap at ~8 evenly spaced labels as history grows)
  const xLabelsSvg = [];
  const labelStride = Math.max(1, Math.ceil(pts.length / 8));
  for (let i = 0; i < pts.length; i++) {
    if (i % labelStride !== 0 && i !== pts.length - 1) continue;
    // Skip penultimate label if too close to final label
    if (i !== pts.length - 1 && pts[pts.length - 1].x - pts[i].x < 48) continue;
    const p = pts[i];
    xLabelsSvg.push(
      `  <text x="${p.x.toFixed(1)}" y="${(baseLineY + 24).toFixed(1)}" text-anchor="middle" fill="#64748B" font-size="11.5" style="font-variant-numeric: tabular-nums;">${formatShortDate(p.date)}</text>`
    );
  }

  // Data point markers & final callout pill
  const dotsSvg = pts.map((p, i) => {
    const isLast = i === pts.length - 1;
    if (isLast) {
      return [
        `  <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="8" fill="#2563EB" fill-opacity="0.14" />`,
        `  <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="#2563EB" stroke="#FFFFFF" stroke-width="2" />`
      ].join('\n');
    }
    return `  <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.5" fill="#FFFFFF" stroke="#2563EB" stroke-width="2" />`;
  });

  const firstDateFmt = formatShortDate(days[0].date);
  const lastDateFmt = formatShortDate(days[days.length - 1].date);
  const totalUniqueStr = formatNum(ledger.totalUniqueClones);
  const totalClonesStr = formatNum(ledger.totalClones);

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none" role="img" aria-label="Cumulative Unique Git Clones: ${totalUniqueStr}">`,
    `  <defs>`,
    `    <linearGradient id="cloneAreaGrad" x1="0" y1="${padT}" x2="0" y2="${baseLineY}" gradientUnits="userSpaceOnUse">`,
    `      <stop offset="0%" stop-color="#2563EB" stop-opacity="0.16" />`,
    `      <stop offset="100%" stop-color="#2563EB" stop-opacity="0.0" />`,
    `    </linearGradient>`,
    `  </defs>`,
    `  <style>`,
    `    text { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }`,
    `  </style>`,
    `  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="16" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5" />`,
    `  <!-- Header -->`,
    `  <text x="28" y="34" fill="#0F172A" font-size="15" font-weight="700">Unique Clone History</text>`,
    `  <text x="28" y="54" fill="#64748B" font-size="11.5">${REPO_SLUG} · Cumulative unique cloners (${firstDateFmt} – ${lastDateFmt} UTC)</text>`,
    `  <!-- Right KPI Summary -->`,
    `  <rect x="${W - 252}" y="18" width="224" height="44" rx="10" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1" />`,
    `  <text x="${W - 140}" y="39" text-anchor="middle" fill="#2563EB" font-size="18" font-weight="700" style="font-variant-numeric: tabular-nums;">${totalUniqueStr} unique</text>`,
    `  <text x="${W - 140}" y="54" text-anchor="middle" fill="#64748B" font-size="11" style="font-variant-numeric: tabular-nums;">${totalClonesStr} total Git clones</text>`,
    `  <!-- Grid & Axes -->`,
    ...yGridSvg,
    ...xLabelsSvg,
    `  <!-- Area & Monotone Curve -->`,
    `  <path d="${areaPath}" fill="url(#cloneAreaGrad)" />`,
    `  <path d="${linePath}" stroke="#2563EB" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />`,
    ...dotsSvg,
    `</svg>`,
    ``
  ].join('\n');
}

export function renderCloneBadgeSvg(ledger) {
  const countStr = formatNum(ledger?.totalUniqueClones || 0);
  const label = 'Unique Clones';
  const leftW = 90;
  const rightTextLen = Math.max(24, Math.round(countStr.length * 6.8));
  const rightW = rightTextLen + 12;
  const totalW = leftW + rightW;
  const leftCenterX = Math.round((leftW / 2) * 10);
  const rightCenterX = Math.round((leftW + rightW / 2) * 10);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="20" role="img" aria-label="${label}: ${countStr}"><title>${label}: ${countStr}</title><g shape-rendering="crispEdges"><rect width="${leftW}" height="20" fill="#363636"/><rect x="${leftW}" width="${rightW}" height="20" fill="#2563eb"/></g><g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="110"><text x="${leftCenterX}" y="140" textLength="780" transform="scale(.1)">${label}</text><text x="${rightCenterX}" y="140" textLength="${rightTextLen * 10}" transform="scale(.1)">${countStr}</text></g></svg>\n`;
}

export function syncReadmeAssetUrls(versionTag) {
  const ver = encodeURIComponent(String(versionTag || '').trim() || '1');
  const badgeUrl = `${RAW_ASSETS_BASE}/badge-clones.svg?v=${ver}`;
  const chartUrl = `${RAW_ASSETS_BASE}/clone-history.svg?v=${ver}`;
  let updatedFiles = 0;

  for (const rel of README_FILES) {
    const fp = path.join(PROJECT_ROOT, rel);
    if (!fs.existsSync(fp)) continue;
    const orig = fs.readFileSync(fp, 'utf8');
    const next = orig
      .replace(/(?:https:\/\/raw\.githubusercontent\.com\/[^"'\s]+\/|\.\.?\/(?:docs\/)?assets\/)badge-clones\.svg(?:\?v=[^"'\s]*)?/g, badgeUrl)
      .replace(/(?:https:\/\/raw\.githubusercontent\.com\/[^"'\s]+\/|\.\.?\/(?:docs\/)?assets\/)clone-history\.svg(?:\?v=[^"'\s]*)?/g, chartUrl);
    if (next !== orig) {
      fs.writeFileSync(fp, next, 'utf8');
      updatedFiles++;
    }
  }
  return updatedFiles;
}

function main() {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  let existing = null;
  if (fs.existsSync(HISTORY_JSON_PATH)) {
    try {
      existing = JSON.parse(fs.readFileSync(HISTORY_JSON_PATH, 'utf8'));
    } catch {}
  }

  const traffic = fetchGitHubClonesTraffic();
  const updatedLedger = mergeCloneTrafficHistory(existing, traffic);
  fs.writeFileSync(HISTORY_JSON_PATH, `${JSON.stringify(updatedLedger, null, 2)}\n`, 'utf8');

  const svg = renderCloneHistorySvg(updatedLedger);
  fs.writeFileSync(CHART_SVG_PATH, svg, 'utf8');

  const badgeSvg = renderCloneBadgeSvg(updatedLedger);
  fs.writeFileSync(BADGE_SVG_PATH, badgeSvg, 'utf8');

  const readmesUpdated = syncReadmeAssetUrls(updatedLedger.totalUniqueClones);

  console.log(
    JSON.stringify(
      {
        ok: true,
        totalUniqueClones: updatedLedger.totalUniqueClones,
        totalClones: updatedLedger.totalClones,
        daysRecorded: updatedLedger.days.length,
        readmesUpdated,
        svgPath: path.relative(PROJECT_ROOT, CHART_SVG_PATH),
        badgePath: path.relative(PROJECT_ROOT, BADGE_SVG_PATH)
      },
      null,
      2
    )
  );
}

if (process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')).toLowerCase()) {
  main();
}
