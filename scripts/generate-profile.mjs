import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const USERNAME = 'taolaadminshopok1';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS_DIR = path.resolve(__dirname, '..', 'assets');

const SANS_FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO_FONT = "'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace";

// Monochrome data ramp (21-day grid & language bar)
const DATA_RAMP = ['#14161C', '#272B36', '#4B5263', '#8E96A8', '#FAFAFA'];
const LANG_COLORS = ['#FAFAFA', '#B4BAC7', '#7A8294', '#4B5263', '#272B36'];

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function safeText(value, maxChars = 120) {
  const clean = String(value ?? '').replace(/\s+/g, ' ').trim();
  const clipped = clean.length > maxChars ? `${clean.slice(0, Math.max(1, maxChars - 3)).trimEnd()}...` : clean;
  return escapeXml(clipped);
}

function formatNumber(n) {
  const num = Number(n);
  return (Number.isFinite(num) ? Math.max(0, Math.round(num)) : 0).toLocaleString('en-US');
}

function estimateMonoWidth(text, fontSize, letterSpacingEm = 0) {
  const str = String(text ?? '');
  return str.length * fontSize * (0.605 + letterSpacingEm);
}

function cardDefs(id, { w, h, rx = 12, dotRight = false, sheenOpacity = 0.055 }) {
  return `
    <linearGradient id="${id}-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0B0C10"/>
      <stop offset="100%" stop-color="#08090C"/>
    </linearGradient>
    <linearGradient id="${id}-border" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3B404D"/>
      <stop offset="35%" stop-color="#1C1F26"/>
      <stop offset="100%" stop-color="#14161B"/>
    </linearGradient>
    <radialGradient id="${id}-spot" cx="50%" cy="0%" r="72%" fx="50%" fy="0%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.055"/>
      <stop offset="65%" stop-color="#FFFFFF" stop-opacity="0.012"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${id}-sheen-grad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="50%" stop-color="#FFFFFF" stop-opacity="${sheenOpacity}"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="${id}-clip">
      <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="${rx}"/>
    </clipPath>${dotRight ? `
    <pattern id="${id}-dots" x="0" y="0" width="16" height="16" patternUnits="userSpaceOnUse">
      <circle cx="8" cy="8" r="0.9" fill="#1C2029"/>
    </pattern>
    <linearGradient id="${id}-dot-fade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="42%" stop-color="#FFFFFF" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="1"/>
    </linearGradient>
    <mask id="${id}-dot-mask">
      <rect x="${Math.round(w * 0.44)}" y="34" width="${Math.round(w * 0.56)}" height="${h - 34}" fill="url(#${id}-dot-fade)"/>
    </mask>` : ''}`;
}

function cardChrome(id, w, h, { rx = 12, dotRight = false, sheenClass = null } = {}) {
  const sweepW = Math.round(Math.max(96, w * 0.24));
  const slant = Math.round(h * 0.42);
  return `
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="${rx}" fill="url(#${id}-bg)"/>
  <g clip-path="url(#${id}-clip)">
    <rect x="0" y="0" width="${w}" height="${h}" fill="url(#${id}-spot)"/>${dotRight ? `
    <rect x="0" y="34" width="${w}" height="${h - 34}" fill="url(#${id}-dots)" mask="url(#${id}-dot-mask)"/>` : ''}${sheenClass ? `
    <g class="${sheenClass}">
      <polygon points="0,0 ${sweepW},0 ${sweepW - slant},${h} ${-slant},${h}" fill="url(#${id}-sheen-grad)"/>
    </g>` : ''}
  </g>
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="${rx}" fill="none" stroke="url(#${id}-border)" stroke-width="1"/>`;
}

function crosshairs(points) {
  return points
    .map(
      ([cx, cy]) =>
        `<path d="M${(cx - 3.5).toFixed(1)},${cy.toFixed(1)} H${(cx + 3.5).toFixed(1)} M${cx.toFixed(1)},${(cy - 3.5).toFixed(1)} V${(cy + 3.5).toFixed(1)}" fill="none" stroke="#525866" stroke-width="1" stroke-linecap="square"/>`,
    )
    .join('\n  ');
}

function statusPill(rightX, centerY, label, tone) {
  const dotColor = tone === 'active' ? '#22C55E' : tone === 'dev' ? '#EAB308' : '#D4D4D8';
  const haloOpacity = tone === 'released' ? '0.16' : '0.25';
  const labelW = estimateMonoWidth(label, 9, 0.12);
  const w = Math.ceil(labelW + 28);
  const x = rightX - w;
  const y = centerY - 10;
  return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="20" rx="10" fill="#101218" stroke="#1E222B" stroke-width="1"/>
  <circle cx="${(x + 11).toFixed(1)}" cy="${centerY.toFixed(1)}" r="5" fill="${dotColor}" fill-opacity="${haloOpacity}" class="dot-halo"/>
  <circle cx="${(x + 11).toFixed(1)}" cy="${centerY.toFixed(1)}" r="2.5" fill="${dotColor}"/>
  <text x="${(x + 20).toFixed(1)}" y="${(centerY + 3.1).toFixed(1)}" font-family="${MONO_FONT}" font-size="9" font-weight="600" letter-spacing="0.12em" fill="#D4D4D8">${escapeXml(label)}</text>`;
}

function miniStar(x, y, size = 9, color = '#9CA3AF') {
  return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${(size / 16).toFixed(4)})"><path d="M8 1.2l2.06 4.18 4.61.67-3.34 3.25.79 4.59L8 11.72 3.88 13.89l.79-4.59L1.33 6.05l4.61-.67L8 1.2z" fill="${color}"/></g>`;
}

function miniArrow(x, y, size = 9, color = '#050507') {
  return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${(size / 16).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter"><path d="M3.5 12.5L12.5 3.5"/><path d="M6 3.5h6.5V10"/></g>`;
}

function sheenRule(name, startX, endX) {
  return `@keyframes ${name} {
      0%, 20% { transform: translateX(${startX}px); opacity: 0; }
      28% { opacity: 1; }
      62% { transform: translateX(${endX}px); opacity: 1; }
      70%, 100% { transform: translateX(${endX}px); opacity: 0; }
    }`;
}

function computeStreaks(days) {
  if (!Array.isArray(days) || days.length === 0) return { currentStreak: 0 };
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let idx = sorted.length - 1;
  if (idx >= 0 && (Number(sorted[idx].count) || 0) === 0 && idx - 1 >= 0) {
    const todayMs = Date.parse(`${sorted[idx].date}T00:00:00Z`);
    const prevMs = Date.parse(`${sorted[idx - 1].date}T00:00:00Z`);
    if ((Number(sorted[idx - 1].count) || 0) > 0 && Math.round((todayMs - prevMs) / 86400000) === 1) {
      idx -= 1;
    }
  }
  let current = 0;
  while (idx >= 0 && (Number(sorted[idx].count) || 0) > 0) {
    if (current > 0) {
      const nextMs = Date.parse(`${sorted[idx + 1].date}T00:00:00Z`);
      const currMs = Date.parse(`${sorted[idx].date}T00:00:00Z`);
      if (Math.round((nextMs - currMs) / 86400000) !== 1) break;
    }
    current += 1;
    idx -= 1;
  }
  return { currentStreak: current };
}

function levelFromCount(count, maxCount) {
  const c = Number(count) || 0;
  if (c <= 0) return 0;
  if (maxCount <= 1) return 4;
  const r = c / maxCount;
  if (r >= 0.78) return 4;
  if (r >= 0.5) return 3;
  if (r >= 0.25) return 2;
  return 1;
}

function graphQLLevel(enumVal, count, maxCount) {
  switch (enumVal) {
    case 'FOURTH_QUARTILE': return 4;
    case 'THIRD_QUARTILE': return 3;
    case 'SECOND_QUARTILE': return 2;
    case 'FIRST_QUARTILE': return 1;
    case 'NONE': return 0;
    default: return levelFromCount(count, maxCount);
  }
}

function buildWindow21(dayMap, endDateStr) {
  const end = endDateStr ? new Date(`${endDateStr}T00:00:00Z`) : new Date();
  end.setUTCHours(0, 0, 0, 0);
  const raw = [];
  for (let i = 20; i >= 0; i--) {
    const d = new Date(end.getTime() - i * 86400000);
    const iso = d.toISOString().slice(0, 10);
    const entry = dayMap.get(iso);
    raw.push({
      date: iso,
      dayOfMonth: d.getUTCDate(),
      count: entry ? Number(entry.count) || 0 : 0,
      rawLevel: entry?.rawLevel ?? null,
    });
  }
  const maxCount = Math.max(0, ...raw.map((r) => r.count));
  return raw.map((r) => ({
    date: r.date,
    dayOfMonth: r.dayOfMonth,
    count: r.count,
    level: r.rawLevel ? graphQLLevel(r.rawLevel, r.count, maxCount) : levelFromCount(r.count, maxCount),
  }));
}

function computeTopLanguages(languageTotals) {
  const entries = Object.entries(languageTotals)
    .filter(([, bytes]) => Number(bytes) > 0)
    .sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, bytes]) => sum + Number(bytes), 0);
  if (total <= 0) return [];
  return entries.slice(0, 5).map(([name, bytes], i) => ({
    name,
    bytes: Number(bytes),
    pct: Math.round((Number(bytes) / total) * 1000) / 10,
    color: LANG_COLORS[i] ?? LANG_COLORS[LANG_COLORS.length - 1],
  }));
}

async function fetchViaGraphQL(token) {
  const query = `
    query($login: String!) {
      user(login: $login) {
        repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
          totalCount
          nodes {
            name
            stargazerCount
            isFork
            languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
              edges { size node { name } }
            }
          }
        }
        contributionsCollection {
          totalCommitContributions
          restrictedContributionsCount
          contributionCalendar {
            weeks {
              contributionDays { date contributionCount contributionLevel }
            }
          }
        }
      }
    }
  `;

  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': `${USERNAME}-architectural-profile`,
    },
    body: JSON.stringify({ query, variables: { login: USERNAME } }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`GraphQL HTTP ${res.status}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors[0].message);
  const user = json.data?.user;
  if (!user) throw new Error('User payload missing');

  const repos = user.repositories?.nodes ?? [];
  const repoStars = {};
  const languageTotals = {};
  let starsEarned = 0;

  for (const repo of repos) {
    if (!repo || repo.isFork) continue;
    const stars = Number(repo.stargazerCount) || 0;
    starsEarned += stars;
    repoStars[String(repo.name).toLowerCase()] = stars;
    for (const edge of repo.languages?.edges ?? []) {
      const name = edge?.node?.name;
      const size = Number(edge?.size) || 0;
      if (name && size > 0) languageTotals[name] = (languageTotals[name] || 0) + size;
    }
  }

  const allDays = [];
  const dayMap = new Map();
  for (const week of user.contributionsCollection?.contributionCalendar?.weeks ?? []) {
    for (const d of week.contributionDays ?? []) {
      const item = {
        date: d.date,
        count: Number(d.contributionCount) || 0,
        rawLevel: d.contributionLevel,
      };
      allDays.push(item);
      dayMap.set(d.date, item);
    }
  }

  const endDate = allDays.length ? allDays[allDays.length - 1].date : undefined;
  const last21Days = buildWindow21(dayMap, endDate);
  const { currentStreak } = computeStreaks(allDays);
  const commitsThisYear =
    (Number(user.contributionsCollection?.totalCommitContributions) || 0) +
    (Number(user.contributionsCollection?.restrictedContributionsCount) || 0);

  return {
    source: 'graphql',
    starsEarned,
    commitsThisYear,
    publicRepos: Number(user.repositories?.totalCount) || repos.length,
    currentStreak,
    last21Days,
    languages: computeTopLanguages(languageTotals),
    repoStars,
  };
}

async function fetchViaREST(token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': `${USERNAME}-architectural-profile`,
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const getJson = async (url) => {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(12000) });
    if (!res.ok) throw new Error(`REST ${res.status}`);
    return res.json();
  };

  const [user, repos, events] = await Promise.all([
    getJson(`https://api.github.com/users/${USERNAME}`),
    getJson(`https://api.github.com/users/${USERNAME}/repos?per_page=100&type=owner`),
    getJson(`https://api.github.com/users/${USERNAME}/events/public?per_page=100`).catch(() => []),
  ]);

  const ownRepos = (Array.isArray(repos) ? repos : []).filter((r) => !r.fork);
  const repoStars = {};
  let starsEarned = 0;

  for (const repo of ownRepos) {
    const stars = Number(repo.stargazers_count) || 0;
    starsEarned += stars;
    repoStars[String(repo.name).toLowerCase()] = stars;
  }

  const languageTotals = {};
  const langResults = await Promise.all(
    ownRepos.map((r) =>
      getJson(`https://api.github.com/repos/${USERNAME}/${encodeURIComponent(r.name)}/languages`).catch(() => null),
    ),
  );
  for (let i = 0; i < ownRepos.length; i++) {
    const map = langResults[i];
    if (map && typeof map === 'object') {
      for (const [lang, bytes] of Object.entries(map)) {
        const val = Number(bytes) || 0;
        if (val > 0) languageTotals[lang] = (languageTotals[lang] || 0) + val;
      }
    } else if (ownRepos[i].language) {
      languageTotals[ownRepos[i].language] = (languageTotals[ownRepos[i].language] || 0) + 1;
    }
  }

  const currentYear = new Date().getUTCFullYear();
  const dayMap = new Map();
  let commitsThisYear = 0;

  for (const ev of Array.isArray(events) ? events : []) {
    const date = typeof ev.created_at === 'string' ? ev.created_at.slice(0, 10) : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    let count = 0;
    if (ev.type === 'PushEvent') {
      count = Number(ev.payload?.size ?? ev.payload?.commits?.length ?? 1) || 1;
      if (Number(date.slice(0, 4)) === currentYear) commitsThisYear += count;
    } else if (['CreateEvent', 'PullRequestEvent', 'IssuesEvent', 'ReleaseEvent'].includes(ev.type)) {
      count = 1;
    }
    if (count > 0) {
      const prev = dayMap.get(date);
      dayMap.set(date, { date, count: (prev?.count || 0) + count, rawLevel: null });
    }
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const last21Days = buildWindow21(dayMap, todayIso);
  const { currentStreak } = computeStreaks([...dayMap.values()]);

  return {
    source: 'rest',
    starsEarned,
    commitsThisYear,
    publicRepos: Number(user.public_repos) || ownRepos.length,
    currentStreak,
    last21Days,
    languages: computeTopLanguages(languageTotals),
    repoStars,
  };
}

function defaultMetrics() {
  return {
    source: 'snapshot',
    starsEarned: 0,
    commitsThisYear: 0,
    publicRepos: 0,
    currentStreak: 0,
    last21Days: buildWindow21(new Map()),
    languages: [],
    repoStars: {},
  };
}

async function fetchMetrics() {
  const token = process.env.GITHUB_TOKEN || '';
  if (token) {
    try {
      return await fetchViaGraphQL(token);
    } catch (err) {
      console.warn(`[graphql] fallback to REST: ${err.message}`);
    }
  }
  try {
    return await fetchViaREST(token);
  } catch (err) {
    console.warn(`[rest] fallback to snapshot: ${err.message}`);
    return defaultMetrics();
  }
}

function wavePath(x0, x1, midY, amp, cycles, samples = 120, envelope = false) {
  const pts = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const x = x0 + (x1 - x0) * t;
    const env = envelope ? Math.pow(Math.sin(t * Math.PI), 0.7) : 1;
    const y =
      midY +
      env * (Math.sin(t * Math.PI * 2 * cycles) * amp + Math.sin(t * Math.PI * 2 * (cycles * 2.15)) * (amp * 0.22));
    pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(2)}`);
  }
  return pts.join(' ');
}

function renderHero() {
  const oscMain = wavePath(512, 812, 126, 22, 4.5, 140, true);
  const oscEcho = wavePath(512, 812, 126, 13, 3.0, 120, true);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="218" viewBox="0 0 840 218" role="img" aria-label="BakiCode">
  <style><![CDATA[
    ${sheenRule('heroSheen', -260, 960)}
    ${sheenRule('bcMetal', -120, 180)}
    @keyframes heroOsc {
      from { stroke-dashoffset: 0; }
      to { stroke-dashoffset: -120; }
    }
    @keyframes heroEcho {
      from { stroke-dashoffset: 0; }
      to { stroke-dashoffset: 90; }
    }
    @keyframes haloBreath {
      0%, 100% { transform: scale(0.92); opacity: 0.75; }
      50% { transform: scale(1.45); opacity: 0.12; }
    }
    .hero-sheen { transform-box: fill-box; transform-origin: center; animation: heroSheen 9s ease-in-out infinite; }
    .bc-sheen { transform-box: fill-box; transform-origin: center; animation: bcMetal 7.5s ease-in-out infinite 1.2s; }
    .osc-flow { stroke-dasharray: 84 36; transform-box: fill-box; transform-origin: center; animation: heroOsc 3.2s linear infinite; }
    .osc-echo { stroke-dasharray: 18 24; transform-box: fill-box; transform-origin: center; animation: heroEcho 5.8s linear infinite; }
    .dot-halo { transform-box: fill-box; transform-origin: center; animation: haloBreath 2.4s ease-in-out infinite; }
  ]]></style>
  <defs>
    ${cardDefs('hero', { w: 840, h: 218, rx: 12, dotRight: true, sheenOpacity: 0.055 })}
    <linearGradient id="hero-osc-g" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#4B5263" stop-opacity="0"/>
      <stop offset="22%" stop-color="#8E96A8" stop-opacity="0.8"/>
      <stop offset="52%" stop-color="#FAFAFA" stop-opacity="0.95"/>
      <stop offset="80%" stop-color="#8E96A8" stop-opacity="0.7"/>
      <stop offset="100%" stop-color="#4B5263" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="hero-wire-g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FAFAFA"/>
      <stop offset="52%" stop-color="#8E96A8"/>
      <stop offset="100%" stop-color="#3B404D"/>
    </linearGradient>
    <linearGradient id="hero-bc-metal" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="hero-bc-clip">
      <rect x="606" y="84" width="112" height="84" rx="8"/>
    </clipPath>
  </defs>
  ${cardChrome('hero', 840, 218, { rx: 12, dotRight: true, sheenClass: 'hero-sheen' })}

  <line x1="1" y1="34.5" x2="839" y2="34.5" stroke="#1A1D24" stroke-width="1"/>
  <text x="24" y="21" font-family="${MONO_FONT}" font-size="10" font-weight="600" letter-spacing="0.14em" fill="#6B7280">${escapeXml('01 // BAKICODE.DEV')}</text>
  <text x="420" y="21" text-anchor="middle" font-family="${MONO_FONT}" font-size="9.5" letter-spacing="0.14em" fill="#4B5563">${escapeXml('10.82 N 106.63 E — HO CHI MINH CITY')}</text>
  <circle cx="762" cy="17.5" r="5" fill="#22C55E" fill-opacity="0.25" class="dot-halo"/>
  <circle cx="762" cy="17.5" r="2.5" fill="#22C55E"/>
  <text x="816" y="21" text-anchor="end" font-family="${MONO_FONT}" font-size="9.5" font-weight="600" letter-spacing="0.14em" fill="#9CA3AF">${escapeXml('ONLINE')}</text>

  ${crosshairs([[14, 48], [826, 48], [14, 204], [826, 204]])}

  <text x="28" y="112" font-family="${SANS_FONT}" font-size="46" font-weight="700" letter-spacing="-0.035em" fill="#FAFAFA">${escapeXml('BakiCode')}</text>
  <text x="28" y="140" font-family="${SANS_FONT}" font-size="13" font-weight="400" fill="#9CA3AF">${escapeXml('Packet-Level Anti-Cheat · Windows Performance Tooling · Game Systems')}</text>
  <line x1="28" y1="162" x2="468" y2="162" stroke="#1A1D24" stroke-width="1"/>
  <text x="28" y="185" font-family="${MONO_FONT}" font-size="10" font-weight="500" letter-spacing="0.09em" fill="#6B7280">${escapeXml('SOLO ENGINEER  //  JAVA · RUST · C# · LOW-LATENCY SYSTEMS')}</text>

  <g>
    <line x1="516" y1="126" x2="808" y2="126" stroke="#1A1D24" stroke-width="1"/>
    <line x1="662" y1="62" x2="662" y2="190" stroke="#161920" stroke-width="1"/>
    <path d="${oscEcho}" fill="none" stroke="#3F4554" stroke-width="1" stroke-opacity="0.55" class="osc-echo"/>
    <path d="${oscMain}" fill="none" stroke="url(#hero-osc-g)" stroke-width="1.35" stroke-linecap="round" class="osc-flow"/>
  </g>

  <g>
    <rect x="606" y="84" width="112" height="84" rx="8" fill="#090A0E" fill-opacity="0.72" stroke="#1F232C" stroke-width="1"/>
    <g fill="none" stroke-linecap="square" stroke-linejoin="miter">
      <path d="M622 100 H646 L654 108 V118 L646 125 L656 133 V145 L646 153 H622 Z" stroke="url(#hero-wire-g)" stroke-width="1.5"/>
      <path d="M628 106 H643 L648 111 V116 L643 121 H628 Z M628 129 H644 L650 134 V142 L644 147 H628 Z" stroke="#525866" stroke-width="1"/>
      <path d="M702 108 L694 100 H674 L666 108 V145 L674 153 H694 L702 145" stroke="url(#hero-wire-g)" stroke-width="1.5"/>
      <path d="M696 111 L691 106 H677 L672 111 V142 L677 147 H691 L696 142" stroke="#525866" stroke-width="1"/>
    </g>
    <g clip-path="url(#hero-bc-clip)">
      <rect x="592" y="76" width="38" height="100" fill="url(#hero-bc-metal)" transform="skewX(-18)" class="bc-sheen"/>
    </g>
    <text x="662" y="182" text-anchor="middle" font-family="${MONO_FONT}" font-size="8" letter-spacing="0.2em" fill="#4B5563">${escapeXml('ARCH // REV.04')}</text>
  </g>
</svg>
`;
}

function renderProjVniac(vniacStars) {
  const showStars = typeof vniacStars === 'number' && vniacStars > 0;
  const wave = wavePath(282, 466, 94, 18, 3.6, 100, true);
  const waveBase = wavePath(282, 466, 94, 18, 3.6, 100, true);
  const gridLines = [
    ...[66, 80, 94, 108, 122].map((y) => `<line x1="274" y1="${y}" x2="474" y2="${y}" stroke="#14161C" stroke-width="1"/>`),
    ...[299, 324, 349, 374, 399, 424, 449].map((x) => `<line x1="${x}" y1="52" x2="${x}" y2="136" stroke="#14161C" stroke-width="1"/>`),
  ].join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="496" height="166" viewBox="0 0 496 166" role="img" aria-label="VNIAC">
  <style><![CDATA[
    ${sheenRule('vniacSheen', -180, 560)}
    @keyframes pktWave { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -120; } }
    @keyframes scanBar { 0% { transform: translateX(0px); opacity: 0; } 12% { opacity: 0.75; } 88% { opacity: 0.75; } 100% { transform: translateX(188px); opacity: 0; } }
    @keyframes haloBreath { 0%, 100% { transform: scale(0.92); opacity: 0.75; } 50% { transform: scale(1.45); opacity: 0.12; } }
    .vniac-sheen { transform-box: fill-box; transform-origin: center; animation: vniacSheen 11s ease-in-out infinite 1s; }
    .pkt-flow { stroke-dasharray: 64 56; transform-box: fill-box; transform-origin: center; animation: pktWave 3.2s linear infinite; }
    .scan-cur { transform-box: fill-box; transform-origin: center; animation: scanBar 3.2s linear infinite; }
    .dot-halo { transform-box: fill-box; transform-origin: center; animation: haloBreath 2.4s ease-in-out infinite; }
  ]]></style>
  <defs>
    ${cardDefs('vniac', { w: 496, h: 166, rx: 12, sheenOpacity: 0.05 })}
    <linearGradient id="vniac-wg" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#4B5263"/>
      <stop offset="50%" stop-color="#FAFAFA"/>
      <stop offset="100%" stop-color="#8E96A8"/>
    </linearGradient>
    <clipPath id="vniac-scope">
      <rect x="274" y="52" width="200" height="84" rx="6"/>
    </clipPath>
  </defs>
  ${cardChrome('vniac', 496, 166, { rx: 12, sheenClass: 'vniac-sheen' })}
  <line x1="1" y1="36.5" x2="495" y2="36.5" stroke="#1A1D24" stroke-width="1"/>
  <text x="22" y="22" font-family="${MONO_FONT}" font-size="10" font-weight="600" letter-spacing="0.14em" fill="#6B7280">${escapeXml('01 / ANTI-CHEAT')}</text>
  ${statusPill(474, 18.5, 'ACTIVE', 'active')}

  <text x="22" y="72" font-family="${SANS_FONT}" font-size="20" font-weight="700" letter-spacing="-0.025em" fill="#FAFAFA">${escapeXml('VNIAC')}</text>
  <text x="22" y="96" font-family="${SANS_FONT}" font-size="12" fill="#9CA3AF">${escapeXml('Server-side packet anti-cheat for')}</text>
  <text x="22" y="114" font-family="${SANS_FONT}" font-size="12" fill="#9CA3AF">${escapeXml('Paper 1.21.x. Zero movement checks.')}</text>
  <text x="22" y="145" font-family="${MONO_FONT}" font-size="9.5" letter-spacing="0.08em" fill="#6B7280">${escapeXml(showStars ? 'JAVA · 0MS OVERHEAD ·' : 'JAVA · 0MS OVERHEAD')}</text>
  ${showStars ? `${miniStar(160, 136.8, 9, '#D4D4D8')}<text x="172" y="145" font-family="${MONO_FONT}" font-size="9.5" font-weight="600" fill="#FAFAFA">${escapeXml(formatNumber(vniacStars))}</text>` : ''}

  <rect x="274.5" y="52.5" width="199" height="83" rx="6" fill="#07080B" stroke="#1A1D24" stroke-width="1"/>
  <g clip-path="url(#vniac-scope)">
    ${gridLines}
    <path d="${waveBase}" fill="none" stroke="#272B36" stroke-width="1.15" stroke-linecap="round"/>
    <path d="${wave}" fill="none" stroke="url(#vniac-wg)" stroke-width="1.5" stroke-linecap="round" class="pkt-flow"/>
    <g class="scan-cur">
      <line x1="280" y1="52" x2="280" y2="136" stroke="#FAFAFA" stroke-opacity="0.24" stroke-width="1"/>
      <circle cx="280" cy="94" r="2.2" fill="#FAFAFA"/>
    </g>
  </g>
  <text x="466" y="64" text-anchor="end" font-family="${MONO_FONT}" font-size="7.5" letter-spacing="0.1em" fill="#4B5563">${escapeXml('PKT // 20HZ')}</text>
</svg>
`;
}

function renderProjHyperX() {
  const heights = [64, 52, 42, 33, 25, 18, 12];
  const shades = ['#FAFAFA', '#C8CDD8', '#9BA3B4', '#747D90', '#586073', '#495062', '#3F4554'];
  const bars = heights
    .map((bh, i) => {
      const bx = 205 + i * 15.5;
      const by = 128 - bh;
      return `<rect x="${bx.toFixed(1)}" y="${by}" width="10" height="${bh}" rx="2" fill="${shades[i]}" class="lat-bar lat-${i}"/>`;
    })
    .join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="332" height="166" viewBox="0 0 332 166" role="img" aria-label="HyperX">
  <style><![CDATA[
    @keyframes barPulse {
      0%, 100% { transform: scaleY(1); opacity: 1; }
      50% { transform: scaleY(0.76); opacity: 0.72; }
    }
    @keyframes haloBreath { 0%, 100% { transform: scale(0.92); opacity: 0.75; } 50% { transform: scale(1.45); opacity: 0.12; } }
    .lat-bar { transform-box: fill-box; transform-origin: center bottom; animation: barPulse 2.4s ease-in-out infinite; }
    .lat-0 { animation-delay: 0s; }
    .lat-1 { animation-delay: 0.18s; }
    .lat-2 { animation-delay: 0.36s; }
    .lat-3 { animation-delay: 0.54s; }
    .lat-4 { animation-delay: 0.72s; }
    .lat-5 { animation-delay: 0.9s; }
    .lat-6 { animation-delay: 1.08s; }
    .dot-halo { transform-box: fill-box; transform-origin: center; animation: haloBreath 2.4s ease-in-out infinite; }
  ]]></style>
  <defs>
    ${cardDefs('hyperx', { w: 332, h: 166, rx: 12 })}
  </defs>
  ${cardChrome('hyperx', 332, 166, { rx: 12 })}
  <line x1="1" y1="36.5" x2="331" y2="36.5" stroke="#1A1D24" stroke-width="1"/>
  <text x="22" y="22" font-family="${MONO_FONT}" font-size="10" font-weight="600" letter-spacing="0.14em" fill="#6B7280">${escapeXml('02 / WINDOWS')}</text>
  ${statusPill(310, 18.5, 'ACTIVE', 'active')}

  <text x="22" y="72" font-family="${SANS_FONT}" font-size="20" font-weight="700" letter-spacing="-0.025em" fill="#FAFAFA">${escapeXml('HyperX')}</text>
  <text x="22" y="96" font-family="${SANS_FONT}" font-size="12" fill="#9CA3AF">${escapeXml('Latency reduction &')}</text>
  <text x="22" y="114" font-family="${SANS_FONT}" font-size="12" fill="#9CA3AF">${escapeXml('system tuning utility.')}</text>
  <text x="22" y="145" font-family="${MONO_FONT}" font-size="8.6" letter-spacing="0.03em" fill="#6B7280">${escapeXml('RUST · C# · discord.gg/hyperxvn')}</text>

  <line x1="202" y1="108" x2="312" y2="108" stroke="#1A1D24" stroke-width="1" stroke-dasharray="2 3"/>
  <line x1="202" y1="128.5" x2="312" y2="128.5" stroke="#272B36" stroke-width="1"/>
  ${bars}
  <text x="310" y="61" text-anchor="end" font-family="${MONO_FONT}" font-size="7.5" letter-spacing="0.1em" fill="#4B5563">${escapeXml('LATENCY')}</text>
</svg>
`;
}

function renderProjBakifs() {
  const nodes = [214, 256, 298, 340];
  const nodeMarkup = nodes
    .map(
      (nx, i) =>
        `<circle cx="${nx}" cy="88" r="5" fill="#090A0D" stroke="${i === 3 ? '#FAFAFA' : '#6B7280'}" stroke-width="1.2"/>
  <circle cx="${nx}" cy="88" r="1.8" fill="${i === 0 || i === 3 ? '#FAFAFA' : '#8E96A8'}"/>`,
    )
    .join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="372" height="166" viewBox="0 0 372 166" role="img" aria-label="BakiFs Client">
  <style><![CDATA[
    @keyframes nodeTravel {
      0% { transform: translateX(0px); opacity: 0; }
      12% { opacity: 1; }
      82% { transform: translateX(126px); opacity: 1; }
      94%, 100% { transform: translateX(126px); opacity: 0; }
    }
    @keyframes haloBreath { 0%, 100% { transform: scale(0.92); opacity: 0.75; } 50% { transform: scale(1.45); opacity: 0.12; } }
    .travel-pulse { transform-box: fill-box; transform-origin: center; animation: nodeTravel 3.5s ease-in-out infinite; }
    .dot-halo { transform-box: fill-box; transform-origin: center; animation: haloBreath 2.4s ease-in-out infinite; }
  ]]></style>
  <defs>
    ${cardDefs('bakifs', { w: 372, h: 166, rx: 12 })}
    <linearGradient id="bakifs-trail" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FAFAFA" stop-opacity="0"/>
      <stop offset="100%" stop-color="#FAFAFA" stop-opacity="0.95"/>
    </linearGradient>
  </defs>
  ${cardChrome('bakifs', 372, 166, { rx: 12 })}
  <line x1="1" y1="36.5" x2="371" y2="36.5" stroke="#1A1D24" stroke-width="1"/>
  <text x="22" y="22" font-family="${MONO_FONT}" font-size="10" font-weight="600" letter-spacing="0.14em" fill="#6B7280">${escapeXml('03 / CLIENT')}</text>
  ${statusPill(350, 18.5, 'IN DEV', 'dev')}

  <text x="22" y="72" font-family="${SANS_FONT}" font-size="20" font-weight="700" letter-spacing="-0.025em" fill="#FAFAFA">${escapeXml('BakiFs Client')}</text>
  <text x="22" y="96" font-family="${SANS_FONT}" font-size="12" fill="#9CA3AF">${escapeXml('Multi-version PvP client')}</text>
  <text x="22" y="114" font-family="${SANS_FONT}" font-size="12" fill="#9CA3AF">${escapeXml('ecosystem.')}</text>
  <text x="22" y="145" font-family="${MONO_FONT}" font-size="9.5" letter-spacing="0.08em" fill="#6B7280">${escapeXml('JAVA · FABRIC')}</text>

  <line x1="214" y1="74" x2="340" y2="74" stroke="#14161C" stroke-width="1"/>
  <line x1="214" y1="88" x2="340" y2="88" stroke="#272B36" stroke-width="1.5"/>
  <g class="travel-pulse">
    <line x1="194" y1="88" x2="214" y2="88" stroke="url(#bakifs-trail)" stroke-width="2" stroke-linecap="round"/>
    <circle cx="214" cy="88" r="3.2" fill="#FAFAFA"/>
  </g>
  ${nodeMarkup}
  <text x="277" y="116" text-anchor="middle" font-family="${MONO_FONT}" font-size="9.5" letter-spacing="0.08em" fill="#9CA3AF">${escapeXml('1.8.9 — 1.21.11')}</text>
</svg>
`;
}

function renderProjSecurity(bloginStars) {
  const showStars = typeof bloginStars === 'number' && bloginStars > 0;
  const rows = [
    ['0', 'F', 'A', 'E', 'S', '2', '5', '6'],
    ['7', 'C', '2', 'F', 'A', '9', 'B', '1'],
    ['E', '4', 'X', 'R', 'A', 'Y', '0', 'D'],
    ['3', '9', '1', 'G', 'C', 'M', '8', 'A'],
  ];
  // Highlight semantic tokens AES256, 2FA, XRAY, GCM
  const hiMap = new Set([
    '0,2', '0,3', '0,4', '0,5', '0,6', '0,7',
    '1,2', '1,3', '1,4',
    '2,2', '2,3', '2,4', '2,5',
    '3,3', '3,4', '3,5',
  ]);
  const cw = 21;
  const ch = 21;
  const ox = 265;
  const oy = 53;

  let cells = '';
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      const x = ox + c * cw;
      const y = oy + r * ch;
      const key = `${r},${c}`;
      const isHi = hiMap.has(key);
      const cls = isHi ? `ch-hi ch-d${(r + c) % 4}` : 'ch-dim';
      const fill = isHi ? '#11141B' : '#090A0E';
      const textFill = isHi ? '#FAFAFA' : '#3F4554';
      cells += `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" fill="${fill}" stroke="#171A21" stroke-width="1"/>
  <text x="${x + cw / 2}" y="${y + 14}" text-anchor="middle" font-family="${MONO_FONT}" font-size="9.2" font-weight="${isHi ? '700' : '400'}" fill="${textFill}" class="${cls}">${rows[r][c]}</text>`;
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="456" height="166" viewBox="0 0 456 166" role="img" aria-label="BLOGIN and AntiXag">
  <style><![CDATA[
    @keyframes cipherShimmer {
      0%, 100% { opacity: 0.42; }
      50% { opacity: 1; }
    }
    @keyframes haloBreath { 0%, 100% { transform: scale(0.92); opacity: 0.65; } 50% { transform: scale(1.38); opacity: 0.14; } }
    .ch-hi { transform-box: fill-box; transform-origin: center; animation: cipherShimmer 4s ease-in-out infinite; }
    .ch-d0 { animation-delay: 0s; }
    .ch-d1 { animation-delay: 0.7s; }
    .ch-d2 { animation-delay: 1.4s; }
    .ch-d3 { animation-delay: 2.1s; }
    .dot-halo { transform-box: fill-box; transform-origin: center; animation: haloBreath 2.4s ease-in-out infinite; }
  ]]></style>
  <defs>
    ${cardDefs('sec', { w: 456, h: 166, rx: 12 })}
  </defs>
  ${cardChrome('sec', 456, 166, { rx: 12 })}
  <line x1="1" y1="36.5" x2="455" y2="36.5" stroke="#1A1D24" stroke-width="1"/>
  <text x="22" y="22" font-family="${MONO_FONT}" font-size="10" font-weight="600" letter-spacing="0.14em" fill="#6B7280">${escapeXml('04 / SECURITY')}</text>
  ${statusPill(434, 18.5, 'RELEASED', 'released')}

  <text x="22" y="72" font-family="${SANS_FONT}" font-size="20" font-weight="700" letter-spacing="-0.025em" fill="#FAFAFA">${escapeXml('BLOGIN & AntiXag')}</text>
  <text x="22" y="96" font-family="${SANS_FONT}" font-size="12" fill="#9CA3AF">${escapeXml('2FA/AES-GCM auth & packet')}</text>
  <text x="22" y="114" font-family="${SANS_FONT}" font-size="12" fill="#9CA3AF">${escapeXml('anti-X-ray protection.')}</text>
  <text x="22" y="145" font-family="${MONO_FONT}" font-size="9.5" letter-spacing="0.08em" fill="#6B7280">${escapeXml(showStars ? 'JAVA · AES-GCM ·' : 'JAVA · AES-GCM')}</text>
  ${showStars ? `${miniStar(129, 136.8, 9, '#D4D4D8')}<text x="141" y="145" font-family="${MONO_FONT}" font-size="9.5" font-weight="600" fill="#FAFAFA">${escapeXml(formatNumber(bloginStars))}</text>` : ''}

  ${cells}
</svg>
`;
}

function renderSpecLoadout() {
  const leftRows = [
    ['CORE', 'Java · Rust · C# · Python · Node.js'],
    ['ENGINE', 'PacketEvents · Paper API · Tauri · Electron'],
    ['INFRA', 'React · PHP · Linux · GitHub Actions'],
  ];
  const rightRows = [
    ['PLAY', 'MC PvP · CS2 · GTA V [SMF] · Delta Force'],
    ['GEAR', 'RX 6600 · Aula F75 · ATK X1 V2'],
    ['AUDIO', 'V-Pop · Late-Night Builds'],
  ];

  const renderRows = (rows, ox) =>
    rows
      .map(([k, v], i) => {
        const y = 74 + i * 42;
        const divider = i < 2 ? `<line x1="${ox + 22}" y1="${y + 18.5}" x2="${ox + 392}" y2="${y + 18.5}" stroke="#1A1D24" stroke-width="1"/>` : '';
        return `<text x="${ox + 22}" y="${y}" font-family="${MONO_FONT}" font-size="9.8" font-weight="600" letter-spacing="0.14em" fill="#6B7280">${escapeXml(k)}</text>
  <text x="${ox + 96}" y="${y}" font-family="${SANS_FONT}" font-size="12.2" font-weight="500" fill="#E5E7EB">${escapeXml(v)}</text>
  ${divider}`;
      })
      .join('\n  ');

  const eqHeights = [8, 15, 11, 16, 9, 13];
  const eqMarkup = eqHeights
    .map((eh, i) => {
      const bx = 782 + i * 5.2;
      const by = 162 - eh;
      return `<rect x="${bx.toFixed(1)}" y="${by}" width="2.8" height="${eh}" rx="1.4" fill="${i === 1 || i === 3 ? '#FAFAFA' : '#8E96A8'}" class="eq-bar eq-${i}"/>`;
    })
    .join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="176" viewBox="0 0 840 176" role="img" aria-label="System stack and loadout">
  <style><![CDATA[
    @keyframes eqMove {
      0%, 100% { transform: scaleY(0.38); }
      50% { transform: scaleY(1); }
    }
    .eq-bar { transform-box: fill-box; transform-origin: center bottom; animation: eqMove 1.6s ease-in-out infinite; }
    .eq-0 { animation-delay: 0s; }
    .eq-1 { animation-delay: 0.24s; }
    .eq-2 { animation-delay: 0.48s; }
    .eq-3 { animation-delay: 0.14s; }
    .eq-4 { animation-delay: 0.62s; }
    .eq-5 { animation-delay: 0.36s; }
  ]]></style>
  <defs>
    ${cardDefs('specL', { w: 414, h: 176, rx: 12 })}
    ${cardDefs('specR', { w: 414, h: 176, rx: 12 })}
  </defs>

  <g>
    ${cardChrome('specL', 414, 176, { rx: 12 })}
    <line x1="1" y1="42.5" x2="413" y2="42.5" stroke="#1A1D24" stroke-width="1"/>
    <text x="22" y="25" font-family="${MONO_FONT}" font-size="10" font-weight="600" letter-spacing="0.14em" fill="#6B7280">${escapeXml('02 // SPEC')}</text>
    <text x="392" y="25" text-anchor="end" font-family="${MONO_FONT}" font-size="10" font-weight="600" letter-spacing="0.14em" fill="#FAFAFA">${escapeXml('SYSTEM STACK')}</text>
    ${renderRows(leftRows, 0)}
  </g>

  <g transform="translate(426,0)">
    ${cardChrome('specR', 414, 176, { rx: 12 })}
    <line x1="1" y1="42.5" x2="413" y2="42.5" stroke="#1A1D24" stroke-width="1"/>
    <text x="22" y="25" font-family="${MONO_FONT}" font-size="10" font-weight="600" letter-spacing="0.14em" fill="#6B7280">${escapeXml('03 // PROFILE')}</text>
    <text x="392" y="25" text-anchor="end" font-family="${MONO_FONT}" font-size="10" font-weight="600" letter-spacing="0.14em" fill="#FAFAFA">${escapeXml('OFF-DUTY // LOADOUT')}</text>
  </g>
  ${renderRows(rightRows, 426)}
  ${eqMarkup}
</svg>
`;
}

function renderTelemetry(metrics) {
  const stats = [
    ['STARS', formatNumber(metrics.starsEarned)],
    ['COMMITS', formatNumber(metrics.commitsThisYear)],
    ['REPOS', formatNumber(metrics.publicRepos)],
    ['STREAK', `${Math.max(0, Number(metrics.currentStreak) || 0)}d`],
  ];

  const statMarkup = stats
    .map(([label, val], i) => {
      const cx = 105 + i * 210;
      return `<text x="${cx}" y="86" text-anchor="middle" font-family="${MONO_FONT}" font-size="30" font-weight="700" fill="#FAFAFA">${escapeXml(val)}</text>
  <text x="${cx}" y="108" text-anchor="middle" font-family="${MONO_FONT}" font-size="9.5" font-weight="600" letter-spacing="0.14em" fill="#6B7280">${escapeXml(label)}</text>`;
    })
    .join('\n  ');

  // 21-day grid: 3 rows x 7 columns inside left bottom half (x=24..396)
  const days = metrics.last21Days.length === 21 ? metrics.last21Days : buildWindow21(new Map());
  let latestActiveIdx = -1;
  for (let i = days.length - 1; i >= 0; i--) {
    if ((Number(days[i].count) || 0) > 0) {
      latestActiveIdx = i;
      break;
    }
  }
  const total21 = days.reduce((s, d) => s + (Number(d.count) || 0), 0);

  const tw = 49;
  const th = 16.5;
  const gx = 5.5;
  const gy = 5;
  const gridCells = days
    .map((d, idx) => {
      const col = idx % 7;
      const row = Math.floor(idx / 7);
      const x = 24 + col * (tw + gx);
      const y = 158 + row * (th + gy);
      const lvl = Math.min(4, Math.max(0, Number(d.level) || 0));
      const fill = DATA_RAMP[lvl];
      const stroke = lvl === 0 ? '#1C1F26' : fill;
      const isPulse = idx === latestActiveIdx;
      return `${isPulse ? `<rect x="${(x - 1.5).toFixed(1)}" y="${(y - 1.5).toFixed(1)}" width="${tw + 3}" height="${th + 3}" rx="4.5" fill="none" stroke="#FAFAFA" stroke-width="1" class="cell-pulse"/>` : ''}<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${tw}" height="${th}" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="1"/>`;
    })
    .join('\n  ');

  // Languages bar (x=444, y=164, w=372, h=7)
  const langs = metrics.languages.length ? metrics.languages : [];
  const barX = 444;
  const barY = 164;
  const barW = 372;
  const barH = 7;
  let cursor = barX;
  const segments = langs
    .map((l, i) => {
      const isLast = i === langs.length - 1;
      const segW = isLast ? Math.max(2, barX + barW - cursor) : Math.max(4, Math.round((l.pct / 100) * barW));
      const x = cursor;
      cursor += segW;
      return `<rect x="${x}" y="${barY}" width="${segW}" height="${barH}" fill="${l.color}"/>`;
    })
    .join('');

  const legendCols = langs.length <= 4 ? 2 : 3;
  const colStep = legendCols === 2 ? 188 : 125;
  const legendMarkup = langs.length
    ? langs
        .map((l, i) => {
          const col = i % legendCols;
          const row = Math.floor(i / legendCols);
          const lx = 444 + col * colStep;
          const ly = 195 + row * 21;
          return `<rect x="${lx}" y="${ly - 6}" width="6" height="6" rx="1.5" fill="${l.color}"/>
  <text x="${lx + 12}" y="${ly}" font-family="${MONO_FONT}" font-size="10" fill="#9CA3AF">${safeText(l.name, 11)} <tspan fill="#FAFAFA">${escapeXml(`${l.pct.toFixed(1)}%`)}</tspan></text>`;
        })
        .join('\n  ')
    : `<text x="444" y="198" font-family="${MONO_FONT}" font-size="10" fill="#4B5563">${escapeXml('NO LANGUAGE DATA')}</text>`;

  const sourceTag = metrics.source === 'graphql' ? 'GRAPHQL' : metrics.source === 'rest' ? 'REST' : 'LOCAL';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="242" viewBox="0 0 840 242" role="img" aria-label="GitHub Telemetry">
  <style><![CDATA[
    @keyframes cellPulse {
      0%, 100% { transform: scale(1); opacity: 0.78; }
      50% { transform: scale(1.06); opacity: 0.16; }
    }
    @keyframes syncPulse {
      0%, 100% { transform: scale(0.92); opacity: 0.75; }
      50% { transform: scale(1.45); opacity: 0.12; }
    }
    .cell-pulse { transform-box: fill-box; transform-origin: center; animation: cellPulse 2.4s ease-in-out infinite; }
    .dot-halo { transform-box: fill-box; transform-origin: center; animation: syncPulse 2.4s ease-in-out infinite; }
  ]]></style>
  <defs>
    ${cardDefs('tel', { w: 840, h: 242, rx: 12 })}
    <clipPath id="tel-bar-clip">
      <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="3.5"/>
    </clipPath>
  </defs>
  ${cardChrome('tel', 840, 242, { rx: 12 })}

  <line x1="1" y1="38.5" x2="839" y2="38.5" stroke="#1A1D24" stroke-width="1"/>
  <text x="24" y="23" font-family="${MONO_FONT}" font-size="10" font-weight="600" letter-spacing="0.14em" fill="#6B7280">${escapeXml('TELEMETRY // LIVE GITHUB METRICS')}</text>
  ${statusPill(816, 19.5, 'AUTO-SYNC 12H', 'active')}

  <line x1="210.5" y1="39" x2="210.5" y2="124" stroke="#1A1D24" stroke-width="1"/>
  <line x1="420.5" y1="39" x2="420.5" y2="241" stroke="#1A1D24" stroke-width="1"/>
  <line x1="630.5" y1="39" x2="630.5" y2="124" stroke="#1A1D24" stroke-width="1"/>
  <line x1="1" y1="124.5" x2="839" y2="124.5" stroke="#1A1D24" stroke-width="1"/>

  ${crosshairs([[14, 52], [826, 52], [14, 228], [826, 228]])}

  ${statMarkup}

  <text x="24" y="148" font-family="${MONO_FONT}" font-size="9.5" font-weight="600" letter-spacing="0.14em" fill="#6B7280">${escapeXml('LAST 21 DAYS')}</text>
  <text x="398" y="148" text-anchor="end" font-family="${MONO_FONT}" font-size="9" letter-spacing="0.1em" fill="#4B5563">${escapeXml(`${formatNumber(total21)} EVENTS`)}</text>
  ${gridCells}

  <text x="444" y="148" font-family="${MONO_FONT}" font-size="9.5" font-weight="600" letter-spacing="0.14em" fill="#6B7280">${escapeXml('LANGUAGES')}</text>
  <text x="816" y="148" text-anchor="end" font-family="${MONO_FONT}" font-size="9" letter-spacing="0.1em" fill="#4B5563">${escapeXml(sourceTag)}</text>
  <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="3.5" fill="#14161C"/>
  <g clip-path="url(#tel-bar-clip)">
    ${segments}
  </g>
  ${legendMarkup}
</svg>
`;
}

function renderButton({ id, label, primary, delay }) {
  const bgFill = primary ? '#FAFAFA' : '#0B0C10';
  const fg = primary ? '#050507' : '#FAFAFA';
  const sheenCol = primary ? '#050507' : '#FFFFFF';
  const sheenOp = primary ? '0.055' : '0.045';
  const labelW = estimateMonoWidth(label, 10.5, 0.14);
  const contentW = labelW + 15;
  const startX = (272 - contentW) / 2;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="272" height="42" viewBox="0 0 272 42" role="img" aria-label="${escapeXml(label)}">
  <style><![CDATA[
    ${sheenRule(`${id}Sheen`, -90, 340)}
    .${id}-sheen { transform-box: fill-box; transform-origin: center; animation: ${id}Sheen ${primary ? '8s' : '11s'} ease-in-out infinite ${delay}s; }
  ]]></style>
  <defs>
    <linearGradient id="${id}-border" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${primary ? '#FFFFFF' : '#3B404D'}"/>
      <stop offset="35%" stop-color="${primary ? '#E4E4E7' : '#1C1F26'}"/>
      <stop offset="100%" stop-color="${primary ? '#D4D4D8' : '#14161B'}"/>
    </linearGradient>
    <linearGradient id="${id}-sh" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${sheenCol}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${sheenCol}" stop-opacity="${sheenOp}"/>
      <stop offset="100%" stop-color="${sheenCol}" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="${id}-clip">
      <rect x="0.5" y="0.5" width="271" height="41" rx="10"/>
    </clipPath>
  </defs>
  <rect x="0.5" y="0.5" width="271" height="41" rx="10" fill="${bgFill}"/>
  <g clip-path="url(#${id}-clip)">
    <g class="${id}-sheen">
      <polygon points="0,0 70,0 50,42 -20,42" fill="url(#${id}-sh)"/>
    </g>
  </g>
  <rect x="0.5" y="0.5" width="271" height="41" rx="10" fill="none" stroke="url(#${id}-border)" stroke-width="1"/>
  <text x="${startX.toFixed(1)}" y="24.5" font-family="${MONO_FONT}" font-size="10.5" font-weight="${primary ? '700' : '600'}" letter-spacing="0.14em" fill="${fg}">${escapeXml(label)}</text>
  ${miniArrow(startX + labelW + 5, 16.5, 9.5, fg)}
</svg>
`;
}

async function main() {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  const metrics = await fetchMetrics();

  const vniacStars = Object.prototype.hasOwnProperty.call(metrics.repoStars, 'vniac-plugin')
    ? metrics.repoStars['vniac-plugin']
    : null;
  const bloginStars = Object.prototype.hasOwnProperty.call(metrics.repoStars, 'blogin-plugin')
    ? metrics.repoStars['blogin-plugin']
    : null;

  const outputs = [
    ['hero.svg', renderHero()],
    ['proj-vniac.svg', renderProjVniac(vniacStars)],
    ['proj-hyperx.svg', renderProjHyperX()],
    ['proj-bakifs.svg', renderProjBakifs()],
    ['proj-security.svg', renderProjSecurity(bloginStars)],
    ['spec-loadout.svg', renderSpecLoadout()],
    ['telemetry.svg', renderTelemetry(metrics)],
    ['btn-repos.svg', renderButton({ id: 'btn-repos', label: 'REPOSITORIES', primary: true, delay: 0.4 })],
    ['btn-hyperx.svg', renderButton({ id: 'btn-hyperx', label: 'HYPERX DISCORD', primary: false, delay: 2.8 })],
    ['btn-vniac.svg', renderButton({ id: 'btn-vniac', label: 'VNIAC RELEASES', primary: false, delay: 5.2 })],
  ];

  for (const [name, content] of outputs) {
    fs.writeFileSync(path.join(ASSETS_DIR, name), content, 'utf8');
  }

  console.log(
    `Generated ${outputs.length} SVGs | source=${metrics.source} | stars=${metrics.starsEarned} | commits=${metrics.commitsThisYear} | repos=${metrics.publicRepos} | streak=${metrics.currentStreak}d | langs=${metrics.languages.map((l) => `${l.name}:${l.pct}%`).join(',')}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
