import fs from 'node:fs';

const USERNAME = 'taolaadminshopok1';
const ASSETS_DIR = new URL('../assets/', import.meta.url);
const SANS_FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO_FONT = "'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace";

const MONO_SHADES = ['#FAFAFA', '#D4D4D8', '#A1A1AA', '#71717A', '#52525B', '#3F3F46'];
const TRACK_DARK = '#1F1F23';

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function truncate(text, maxChars) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, Math.max(1, maxChars - 3)).trimEnd()}...`;
}

function wrapLines(text, maxCharsPerLine, maxLines = 2) {
  const words = String(text ?? '').replace(/\s+/g, ' ').trim().split(' ');
  const lines = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
      continue;
    }
    const candidate = `${current} ${word}`;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }

  const usedWords = lines.join(' ').split(' ').filter(Boolean).length;
  const remaining = words.slice(usedWords).join(' ');
  if (lines.length < maxLines && remaining) {
    lines.push(truncate(remaining, maxCharsPerLine));
  }
  return lines.slice(0, maxLines);
}

function formatNumber(n) {
  const num = Number(n) || 0;
  return num.toLocaleString('en-US');
}

function estimateTextWidth(text, fontSize, isMono = false) {
  const str = String(text ?? '');
  let units = 0;
  for (const ch of str) {
    if (isMono) {
      units += 0.62;
    } else if ('ijlI.,:|!· '.includes(ch)) {
      units += 0.30;
    } else if ('MW@#%&'.includes(ch)) {
      units += 0.84;
    } else if (ch >= 'A' && ch <= 'Z') {
      units += 0.66;
    } else if (ch >= '0' && ch <= '9') {
      units += 0.56;
    } else {
      units += 0.53;
    }
  }
  return units * fontSize;
}

function glassDefs(idPrefix, options = {}) {
  const { includeDotGrid = false, includeSheen = false } = options;
  return `
  <defs>
    <linearGradient id="${idPrefix}-glass-top" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.06"/>
      <stop offset="38%" stop-color="#FFFFFF" stop-opacity="0.015"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="${idPrefix}-tile-glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.045"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="${idPrefix}-featured-glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.09"/>
      <stop offset="55%" stop-color="#FFFFFF" stop-opacity="0.02"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    ${includeSheen ? `
    <linearGradient id="${idPrefix}-diag-sheen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.045"/>
      <stop offset="32%" stop-color="#FFFFFF" stop-opacity="0.01"/>
      <stop offset="55%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>` : ''}
    ${includeDotGrid ? `
    <pattern id="${idPrefix}-dots" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.05" fill="#52525B"/>
    </pattern>
    <radialGradient id="${idPrefix}-dots-fade" cx="92%" cy="14%" r="52%" fx="92%" fy="14%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.65"/>
      <stop offset="65%" stop-color="#FFFFFF" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
    <mask id="${idPrefix}-dots-mask">
      <rect x="0" y="0" width="840" height="196" fill="url(#${idPrefix}-dots-fade)"/>
    </mask>` : ''}
  </defs>`;
}

const ICONS = {
  pin: (x, y, size = 13, color = '#A1A1AA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></g>`,
  code: (x, y, size = 13, color = '#A1A1AA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></g>`,
  user: (x, y, size = 13, color = '#A1A1AA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></g>`,
  layers: (x, y, size = 16, color = '#FAFAFA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></g>`,
  sliders: (x, y, size = 16, color = '#FAFAFA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/></g>`,
  gamepad: (x, y, size = 15, color = '#D4D4D8') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><line x1="6" x2="10" y1="12" y2="12"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="15" x2="15.01" y1="13" y2="13"/><line x1="18" x2="18.01" y1="11" y2="11"/><rect width="20" height="12" x="2" y="6" rx="2"/></g>`,
  cpu: (x, y, size = 15, color = '#D4D4D8') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/></g>`,
  headphones: (x, y, size = 15, color = '#D4D4D8') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/></g>`,
  shield: (x, y, size = 18, color = '#FAFAFA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></g>`,
  gauge: (x, y, size = 18, color = '#FAFAFA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></g>`,
  box: (x, y, size = 18, color = '#FAFAFA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></g>`,
  lock: (x, y, size = 18, color = '#FAFAFA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></g>`,
  arrowUpRight: (x, y, size = 15, color = '#71717A') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></g>`,
  pulse: (x, y, size = 16, color = '#FAFAFA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></g>`,
  star: (x, y, size = 14, color = '#A1A1AA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></g>`,
  commit: (x, y, size = 14, color = '#A1A1AA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><line x1="3" x2="9" y1="12" y2="12"/><line x1="15" x2="21" y1="12" y2="12"/></g>`,
  repo: (x, y, size = 14, color = '#A1A1AA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></g>`,
  users: (x, y, size = 14, color = '#A1A1AA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></g>`,
  flame: (x, y, size = 15, color = '#FAFAFA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></g>`,
  award: (x, y, size = 15, color = '#A1A1AA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></g>`,
  tag: (x, y, size = 14, color = '#FAFAFA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/></g>`,
  folder: (x, y, size = 14, color = '#09090B') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></g>`,
};

function computeStreaks(days) {
  if (!Array.isArray(days) || days.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let longest = 0;
  let running = 0;

  for (let i = 0; i < sorted.length; i++) {
    const count = Number(sorted[i].count) || 0;
    if (count > 0) {
      if (i > 0) {
        const prev = Date.parse(`${sorted[i - 1].date}T00:00:00Z`);
        const curr = Date.parse(`${sorted[i].date}T00:00:00Z`);
        const diffDays = Math.round((curr - prev) / 86400000);
        running = diffDays === 1 ? running + 1 : 1;
      } else {
        running = 1;
      }
      if (running > longest) longest = running;
    } else {
      running = 0;
    }
  }

  let current = 0;
  let idx = sorted.length - 1;
  // Allow yesterday's streak to stay alive if today has zero commits yet.
  if (idx >= 0 && (Number(sorted[idx].count) || 0) === 0) {
    const lastActive = idx - 1;
    if (lastActive >= 0 && (Number(sorted[lastActive].count) || 0) > 0) {
      const todayMs = Date.parse(`${sorted[idx].date}T00:00:00Z`);
      const prevMs = Date.parse(`${sorted[lastActive].date}T00:00:00Z`);
      if (Math.round((todayMs - prevMs) / 86400000) === 1) {
        idx = lastActive;
      }
    }
  }

  while (idx >= 0 && (Number(sorted[idx].count) || 0) > 0) {
    if (current > 0) {
      const nextMs = Date.parse(`${sorted[idx + 1].date}T00:00:00Z`);
      const currMs = Date.parse(`${sorted[idx].date}T00:00:00Z`);
      if (Math.round((nextMs - currMs) / 86400000) !== 1) break;
    }
    current += 1;
    idx -= 1;
  }

  return { currentStreak: current, longestStreak: longest };
}

function levelFromCount(count, maxCount) {
  if (!count || count <= 0) return 0;
  if (maxCount <= 1) return 4;
  const ratio = count / maxCount;
  if (ratio >= 0.75) return 4;
  if (ratio >= 0.45) return 3;
  if (ratio >= 0.2) return 2;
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

function buildDateWindow21(dayMap, endDateStr) {
  const end = endDateStr ? new Date(`${endDateStr}T00:00:00Z`) : new Date();
  end.setUTCHours(0, 0, 0, 0);
  const days = [];
  for (let i = 20; i >= 0; i--) {
    const d = new Date(end.getTime() - i * 86400000);
    const iso = d.toISOString().slice(0, 10);
    const entry = dayMap.get(iso);
    days.push({
      date: iso,
      dayOfMonth: d.getUTCDate(),
      weekday: d.getUTCDay(),
      count: entry ? Number(entry.count) || 0 : 0,
      rawLevel: entry?.rawLevel ?? null,
    });
  }
  const maxCount = Math.max(0, ...days.map((d) => d.count));
  return days.map((d) => ({
    date: d.date,
    dayOfMonth: d.dayOfMonth,
    weekday: d.weekday,
    count: d.count,
    level: d.rawLevel ? graphQLLevel(d.rawLevel, d.count, maxCount) : levelFromCount(d.count, maxCount),
  }));
}

function computeTopLanguages(languageTotals) {
  const entries = Object.entries(languageTotals)
    .filter(([, bytes]) => bytes > 0)
    .sort((a, b) => b[1] - a[1]);
  const totalBytes = entries.reduce((sum, [, bytes]) => sum + bytes, 0);
  if (totalBytes === 0) return [];
  return entries.slice(0, 6).map(([name, bytes], idx) => ({
    name,
    bytes,
    pct: Math.round((bytes / totalBytes) * 1000) / 10,
    color: MONO_SHADES[idx] ?? MONO_SHADES[MONO_SHADES.length - 1],
  }));
}

async function fetchAvatarDataUri() {
  const url = `https://github.com/${USERNAME}.png?size=240`;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': `${USERNAME}-profile-generator` },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const contentType = (res.headers.get('content-type') || 'image/png').split(';')[0].trim();
    const mime = contentType.startsWith('image/') ? contentType : 'image/png';
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 100) throw new Error('Avatar payload too small');
    return `data:${mime};base64,${buf.toString('base64')}`;
  } catch (err) {
    console.warn(`[avatar] fallback to monogram: ${err.message}`);
    return null;
  }
}

async function fetchViaGraphQL(token) {
  const query = `
    query($login: String!) {
      user(login: $login) {
        followers { totalCount }
        repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
          totalCount
          nodes {
            name
            stargazerCount
            isFork
            languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
              edges {
                size
                node { name }
              }
            }
          }
        }
        contributionsCollection {
          totalCommitContributions
          restrictedContributionsCount
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                weekday
                contributionCount
                contributionLevel
              }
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
      'User-Agent': `${USERNAME}-profile-generator`,
    },
    body: JSON.stringify({ query, variables: { login: USERNAME } }),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) throw new Error(`GraphQL HTTP ${res.status}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors[0].message);
  const user = json.data?.user;
  if (!user) throw new Error('GraphQL user not found');

  const repos = user.repositories?.nodes ?? [];
  const repoStars = {};
  const languageTotals = {};
  let starsEarned = 0;

  for (const repo of repos) {
    if (!repo || repo.isFork) continue;
    const stars = Number(repo.stargazerCount) || 0;
    starsEarned += stars;
    repoStars[repo.name.toLowerCase()] = stars;
    for (const edge of repo.languages?.edges ?? []) {
      const lang = edge?.node?.name;
      const size = Number(edge?.size) || 0;
      if (lang && size > 0) {
        languageTotals[lang] = (languageTotals[lang] || 0) + size;
      }
    }
  }

  const allDays = [];
  const dayMap = new Map();
  for (const week of user.contributionsCollection?.contributionCalendar?.weeks ?? []) {
    for (const d of week.contributionDays ?? []) {
      const entry = {
        date: d.date,
        dayOfMonth: Number(d.date.slice(8, 10)),
        weekday: Number(d.weekday),
        count: Number(d.contributionCount) || 0,
        rawLevel: d.contributionLevel,
      };
      allDays.push(entry);
      dayMap.set(d.date, entry);
    }
  }

  const endDate = allDays.length ? allDays[allDays.length - 1].date : undefined;
  const last21Days = buildDateWindow21(dayMap, endDate);
  const { currentStreak, longestStreak } = computeStreaks(allDays);
  const commitsThisYear =
    (Number(user.contributionsCollection?.totalCommitContributions) || 0) +
    (Number(user.contributionsCollection?.restrictedContributionsCount) || 0);

  return {
    source: 'graphql',
    starsEarned,
    commitsThisYear,
    publicRepos: Number(user.repositories?.totalCount) || repos.length,
    followers: Number(user.followers?.totalCount) || 0,
    last21Days,
    currentStreak,
    longestStreak,
    languages: computeTopLanguages(languageTotals),
    repoStars,
  };
}

async function fetchViaREST(token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': `${USERNAME}-profile-generator`,
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const getJson = async (url) => {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(12000) });
    if (!res.ok) throw new Error(`REST ${res.status}: ${url}`);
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
    repoStars[repo.name.toLowerCase()] = stars;
  }

  const languageTotals = {};
  const langResults = await Promise.all(
    ownRepos.map((r) =>
      getJson(`https://api.github.com/repos/${USERNAME}/${encodeURIComponent(r.name)}/languages`).catch(() => null),
    ),
  );

  for (let i = 0; i < ownRepos.length; i++) {
    const langs = langResults[i];
    if (langs && typeof langs === 'object') {
      for (const [name, bytes] of Object.entries(langs)) {
        const val = Number(bytes) || 0;
        if (val > 0) languageTotals[name] = (languageTotals[name] || 0) + val;
      }
    } else if (ownRepos[i].language) {
      languageTotals[ownRepos[i].language] = (languageTotals[ownRepos[i].language] || 0) + 1;
    }
  }

  const currentYear = new Date().getUTCFullYear();
  const dayMap = new Map();
  let commitsThisYear = 0;

  for (const ev of Array.isArray(events) ? events : []) {
    const created = typeof ev.created_at === 'string' ? ev.created_at : '';
    const date = created.slice(0, 10);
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

  const allDays = [...dayMap.values()].sort((a, b) => a.date.localeCompare(b.date));
  const last21Days = buildDateWindow21(dayMap);
  const { currentStreak, longestStreak } = computeStreaks(allDays);

  return {
    source: 'rest',
    starsEarned,
    commitsThisYear,
    publicRepos: Number(user.public_repos) || ownRepos.length,
    followers: Number(user.followers) || 0,
    last21Days,
    currentStreak,
    longestStreak,
    languages: computeTopLanguages(languageTotals),
    repoStars,
  };
}

function defaultMetrics() {
  return {
    source: 'fallback',
    starsEarned: 0,
    commitsThisYear: 0,
    publicRepos: 0,
    followers: 0,
    last21Days: buildDateWindow21(new Map()),
    currentStreak: 0,
    longestStreak: 0,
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
      console.warn(`[graphql] falling back to REST: ${err.message}`);
    }
  }
  try {
    return await fetchViaREST(token);
  } catch (err) {
    console.warn(`[rest] falling back to empty metrics: ${err.message}`);
    return defaultMetrics();
  }
}

function renderHero(avatarDataUri) {
  const cx = 98;
  const cy = 98;
  const r = 56;

  const avatarMarkup = avatarDataUri
    ? `<clipPath id="hero-avatar-clip"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>
       <image href="${avatarDataUri}" x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#hero-avatar-clip)"/>`
    : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#18181C"/>
       <line x1="${cx - 32}" y1="${cy}" x2="${cx + 32}" y2="${cy}" stroke="#27272A" stroke-width="1"/>
       <line x1="${cx}" y1="${cy - 32}" x2="${cx}" y2="${cy + 32}" stroke="#27272A" stroke-width="1"/>
       <text x="${cx}" y="${cy + 11}" text-anchor="middle" font-family="${SANS_FONT}" font-size="30" font-weight="700" letter-spacing="-1" fill="#FAFAFA">BC</text>`;

  const pills = [
    { icon: 'pin', label: 'Ho Chi Minh City, VN' },
    { icon: 'code', label: 'Java · Rust · C#' },
    { icon: 'user', label: 'Solo Dev' },
  ];

  let pillX = 192;
  const pillMarkup = pills
    .map((p) => {
      const w = Math.ceil(estimateTextWidth(p.label, 11.5) + 46);
      const x = pillX;
      pillX += w + 10;
      return `
  <g>
    <rect x="${x}" y="140" width="${w}" height="28" rx="14" fill="#18181C" stroke="#27272A" stroke-width="1"/>
    <rect x="${x + 1}" y="141" width="${w - 2}" height="26" rx="13" fill="url(#hero-tile-glass)"/>
    ${ICONS[p.icon](x + 11, 147.5, 13, '#A1A1AA')}
    <text x="${x + 30}" y="158" font-family="${SANS_FONT}" font-size="11.5" font-weight="500" fill="#D4D4D8">${escapeXml(p.label)}</text>
  </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="196" viewBox="0 0 840 196" role="img" aria-label="BakiCode profile header">
  ${glassDefs('hero', { includeDotGrid: true, includeSheen: true })}
  <defs>
    <clipPath id="hero-card-clip">
      <rect x="0.5" y="0.5" width="839" height="195" rx="18"/>
    </clipPath>
  </defs>
  <rect x="0.5" y="0.5" width="839" height="195" rx="18" fill="#111114"/>
  <g clip-path="url(#hero-card-clip)">
    <rect x="0" y="0" width="840" height="196" fill="url(#hero-glass-top)"/>
    <rect x="0" y="0" width="840" height="196" fill="url(#hero-dots)" mask="url(#hero-dots-mask)"/>
    <polygon points="0,0 440,0 280,196 0,196" fill="url(#hero-diag-sheen)"/>
    <line x1="18" y1="1.2" x2="822" y2="1.2" stroke="#FFFFFF" stroke-opacity="0.09" stroke-width="1"/>
  </g>
  <rect x="0.5" y="0.5" width="839" height="195" rx="18" fill="none" stroke="#27272A" stroke-width="1"/>

  <circle cx="${cx}" cy="${cy}" r="66" fill="#09090B" stroke="#27272A" stroke-width="1"/>
  <circle cx="${cx}" cy="${cy}" r="60" fill="none" stroke="#3F3F46" stroke-width="1"/>
  ${avatarMarkup}
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#FFFFFF" stroke-opacity="0.08" stroke-width="1"/>

  <circle cx="139" cy="139" r="9.5" fill="#111114"/>
  <circle cx="139" cy="139" r="4.5" fill="none" stroke="#A1A1AA" stroke-width="1.2" opacity="0.6">
    <animate attributeName="r" values="4.5;10.5;4.5" dur="2.8s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0.6;0;0.6" dur="2.8s" repeatCount="indefinite"/>
  </circle>
  <circle cx="139" cy="139" r="4.5" fill="#FAFAFA"/>

  <text x="192" y="54" font-family="${MONO_FONT}" font-size="11" font-weight="500" letter-spacing="1.6" fill="#71717A">${escapeXml('BAKICODE // MADOEZ')}</text>
  <text x="192" y="94" font-family="${SANS_FONT}" font-size="34" font-weight="700" letter-spacing="-0.8" fill="#FAFAFA">${escapeXml('BakiCode')}</text>
  <text x="192" y="121" font-family="${SANS_FONT}" font-size="13.5" font-weight="400" fill="#A1A1AA">${escapeXml(truncate('Packet-Level Anti-Cheat · Windows Performance Tooling · Game Systems', 78))}</text>
  ${pillMarkup}
</svg>
`;
}

function renderBentoBio() {
  const stackRows = [
    { label: 'CORE', items: ['Java', 'Rust', 'C#', 'Python', 'Node.js'] },
    { label: 'SYSTEMS', items: ['PacketEvents', 'Paper API', 'Tauri', 'Electron', 'React'] },
    { label: 'WEB & OPS', items: ['PHP', 'GitHub Actions', 'Linux'] },
  ];

  let stackMarkup = '';
  stackRows.forEach((row, idx) => {
    const baseY = 66 + idx * 54;
    stackMarkup += `<text x="24" y="${baseY}" font-family="${MONO_FONT}" font-size="9.5" font-weight="600" letter-spacing="1.2" fill="#71717A">${escapeXml(row.label)}</text>`;
    let px = 24;
    for (const item of row.items) {
      const pw = Math.ceil(estimateTextWidth(item, 11) + 20);
      stackMarkup += `
      <rect x="${px}" y="${baseY + 8}" width="${pw}" height="25" rx="7" fill="#18181C" stroke="#27272A" stroke-width="1"/>
      <text x="${px + pw / 2}" y="${baseY + 24.5}" text-anchor="middle" font-family="${SANS_FONT}" font-size="11" font-weight="500" fill="#D4D4D8">${escapeXml(item)}</text>`;
      px += pw + 7;
    }
  });

  const loadoutRows = [
    { icon: 'gamepad', label: 'GAMES', value: 'Minecraft PvP · CS2 · GTA V [SMF] · Delta Force' },
    { icon: 'cpu', label: 'LOADOUT', value: 'RX 6600 · Aula F75 · ATK X1 V2' },
    { icon: 'headphones', label: 'SOUNDTRACK', value: 'V-Pop · Late-Night Builds' },
  ];

  const loadoutMarkup = loadoutRows
    .map((row, idx) => {
      const y = 62 + idx * 55;
      return `
  <g>
    <rect x="472" y="${y}" width="344" height="47" rx="10" fill="#18181C" stroke="#27272A" stroke-width="1"/>
    <rect x="473" y="${y + 1}" width="342" height="45" rx="9" fill="url(#bio-tile-glass)"/>
    <rect x="482" y="${y + 8.5}" width="30" height="30" rx="8" fill="#111114" stroke="#27272A" stroke-width="1"/>
    ${ICONS[row.icon](489.5, y + 16, 15, '#D4D4D8')}
    <text x="522" y="${y + 19}" font-family="${MONO_FONT}" font-size="9.5" font-weight="600" letter-spacing="1.0" fill="#71717A">${escapeXml(row.label)}</text>
    <text x="522" y="${y + 35}" font-family="${SANS_FONT}" font-size="11.2" font-weight="500" fill="#E4E4E7">${escapeXml(truncate(row.value, 48))}</text>
  </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="236" viewBox="0 0 840 236" role="img" aria-label="Tech stack and loadout">
  ${glassDefs('bio')}
  <g>
    <rect x="0.5" y="0.5" width="431" height="235" rx="16" fill="#111114"/>
    <rect x="0.5" y="0.5" width="431" height="235" rx="16" fill="url(#bio-glass-top)"/>
    <line x1="16" y1="1.2" x2="416" y2="1.2" stroke="#FFFFFF" stroke-opacity="0.08" stroke-width="1"/>
    <rect x="0.5" y="0.5" width="431" height="235" rx="16" fill="none" stroke="#27272A" stroke-width="1"/>
    ${ICONS.layers(24, 17, 15, '#FAFAFA')}
    <text x="47" y="29" font-family="${SANS_FONT}" font-size="14" font-weight="600" fill="#FAFAFA">${escapeXml('Tech Stack')}</text>
    <rect x="348" y="15" width="60" height="20" rx="10" fill="#18181C" stroke="#27272A" stroke-width="1"/>
    <text x="378" y="28.5" text-anchor="middle" font-family="${MONO_FONT}" font-size="9.5" fill="#71717A">${escapeXml('13 tools')}</text>
    <line x1="24" y1="46" x2="408" y2="46" stroke="#27272A" stroke-width="1"/>
    ${stackMarkup}
  </g>
  <g>
    <rect x="448.5" y="0.5" width="391" height="235" rx="16" fill="#111114"/>
    <rect x="448.5" y="0.5" width="391" height="235" rx="16" fill="url(#bio-glass-top)"/>
    <line x1="464" y1="1.2" x2="824" y2="1.2" stroke="#FFFFFF" stroke-opacity="0.08" stroke-width="1"/>
    <rect x="448.5" y="0.5" width="391" height="235" rx="16" fill="none" stroke="#27272A" stroke-width="1"/>
    ${ICONS.sliders(472, 17, 15, '#FAFAFA')}
    <text x="495" y="29" font-family="${SANS_FONT}" font-size="14" font-weight="600" fill="#FAFAFA">${escapeXml('Off-Duty & Loadout')}</text>
    <line x1="472" y1="46" x2="816" y2="46" stroke="#27272A" stroke-width="1"/>
    ${loadoutMarkup}
  </g>
</svg>
`;
}

function renderProjectCard(project, index) {
  const idPrefix = `proj${index}`;
  const descLines = wrapLines(project.description, 56, 2);
  const langW = Math.ceil(estimateTextWidth(project.language, 10.5, true) + 32);
  const rightIsStars = typeof project.stars === 'number';
  const rightText = rightIsStars ? formatNumber(project.stars) : project.fallbackStatus;
  const rightW = Math.ceil(
    estimateTextWidth(rightText, 10.5, true) + (rightIsStars ? 32 : 20),
  );
  const rightX = 396 - rightW;

  const descMarkup = descLines
    .map(
      (line, i) =>
        `<text x="18" y="${73 + i * 16}" font-family="${SANS_FONT}" font-size="11.8" font-weight="400" fill="#A1A1AA">${escapeXml(line)}</text>`,
    )
    .join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="414" height="138" viewBox="0 0 414 138" role="img" aria-label="${escapeXml(project.title)}">
  ${glassDefs(idPrefix)}
  <rect x="0.5" y="0.5" width="413" height="137" rx="16" fill="#111114"/>
  <rect x="0.5" y="0.5" width="413" height="137" rx="16" fill="url(#${idPrefix}-glass-top)"/>
  <line x1="16" y1="1.2" x2="398" y2="1.2" stroke="#FFFFFF" stroke-opacity="0.08" stroke-width="1"/>
  <rect x="0.5" y="0.5" width="413" height="137" rx="16" fill="none" stroke="#27272A" stroke-width="1"/>

  <rect x="18" y="16" width="36" height="36" rx="10" fill="#18181C" stroke="#3F3F46" stroke-width="1"/>
  <rect x="19" y="17" width="34" height="34" rx="9" fill="url(#${idPrefix}-tile-glass)"/>
  ${ICONS[project.icon](27, 25, 18, '#FAFAFA')}

  <text x="65" y="39" font-family="${SANS_FONT}" font-size="14.5" font-weight="600" letter-spacing="-0.2" fill="#FAFAFA">${escapeXml(truncate(project.title, 28))}</text>
  ${ICONS.arrowUpRight(380, 18, 15, '#71717A')}

  ${descMarkup}

  <rect x="18" y="101" width="${langW}" height="22" rx="6" fill="#18181C" stroke="#27272A" stroke-width="1"/>
  <circle cx="29" cy="112" r="3" fill="#A1A1AA"/>
  <text x="38" y="115.5" font-family="${MONO_FONT}" font-size="10.2" font-weight="500" fill="#D4D4D8">${escapeXml(project.language)}</text>

  <rect x="${rightX}" y="101" width="${rightW}" height="22" rx="11" fill="#18181C" stroke="${rightIsStars ? '#3F3F46' : '#27272A'}" stroke-width="1"/>
  ${rightIsStars ? ICONS.star(rightX + 9, 106, 12, '#D4D4D8') : ''}
  <text x="${rightIsStars ? rightX + 25 : rightX + rightW / 2}" y="115.5" ${rightIsStars ? '' : 'text-anchor="middle"'} font-family="${MONO_FONT}" font-size="10.2" font-weight="600" fill="${rightIsStars ? '#FAFAFA' : '#A1A1AA'}">${escapeXml(rightText)}</text>
</svg>
`;
}

function renderTelemetry(metrics) {
  const stats = [
    { label: 'Stars Earned', value: formatNumber(metrics.starsEarned), icon: 'star' },
    { label: 'Commits This Year', value: formatNumber(metrics.commitsThisYear), icon: 'commit' },
    { label: 'Public Repos', value: formatNumber(metrics.publicRepos), icon: 'repo' },
    { label: 'Followers', value: formatNumber(metrics.followers), icon: 'users' },
  ];

  const statTiles = stats
    .map((st, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 22 + col * 216;
      const y = 60 + row * 81;
      return `
  <g>
    <rect x="${x}" y="${y}" width="204" height="69" rx="11" fill="#18181C" stroke="#27272A" stroke-width="1"/>
    <rect x="${x + 1}" y="${y + 1}" width="202" height="67" rx="10" fill="url(#tel-tile-glass)"/>
    ${ICONS[st.icon](x + 14, y + 14, 14, '#A1A1AA')}
    <text x="${x + 34}" y="${y + 25}" font-family="${SANS_FONT}" font-size="11.5" font-weight="500" fill="#A1A1AA">${escapeXml(st.label)}</text>
    <text x="${x + 14}" y="${y + 54}" font-family="${MONO_FONT}" font-size="22" font-weight="700" fill="#FAFAFA">${escapeXml(st.value)}</text>
  </g>`;
    })
    .join('');

  // Align the 21-day window to actual S M T W T F S weekday columns.
  const days = metrics.last21Days.length ? metrics.last21Days : buildDateWindow21(new Map());
  const firstWeekday = days[0].weekday;
  const totalSlots = firstWeekday + days.length;
  const numRows = Math.ceil(totalSlots / 7);
  const tileW = 42;
  const colGap = 6;
  const gridX = 454 + Math.floor((364 - (7 * tileW + 6 * colGap)) / 2);
  const tileH = numRows <= 3 ? 28 : 21;
  const rowGap = numRows <= 3 ? 6 : 4;
  const gridY = numRows <= 3 ? 100 : 99;
  const total21 = days.reduce((sum, d) => sum + (Number(d.count) || 0), 0);

  const dayHeaders = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
    .map((letter, col) => {
      const cx = gridX + col * (tileW + colGap) + tileW / 2;
      return `<text x="${cx}" y="92" text-anchor="middle" font-family="${MONO_FONT}" font-size="9.5" font-weight="600" fill="#71717A">${letter}</text>`;
    })
    .join('');

  const lastDate = days[days.length - 1]?.date;
  const dayCells = days
    .map((d, idx) => {
      const slot = firstWeekday + idx;
      const col = slot % 7;
      const row = Math.floor(slot / 7);
      const x = gridX + col * (tileW + colGap);
      const y = gridY + row * (tileH + rowGap);
      const isToday = d.date === lastDate;
      let fill = '#18181C';
      let stroke = '#27272A';
      let textFill = '#71717A';

      if (d.level >= 4 || (isToday && d.count > 0)) {
        fill = '#FAFAFA';
        stroke = '#FAFAFA';
        textFill = '#09090B';
      } else if (d.level === 3) {
        fill = '#D4D4D8';
        stroke = '#D4D4D8';
        textFill = '#09090B';
      } else if (d.level === 2) {
        fill = '#71717A';
        stroke = '#71717A';
        textFill = '#09090B';
      } else if (d.level === 1) {
        fill = '#3F3F46';
        stroke = '#52525B';
        textFill = '#D4D4D8';
      } else if (isToday) {
        stroke = '#52525B';
        textFill = '#A1A1AA';
      }

      const fontSize = numRows <= 3 ? 10.5 : 9.8;
      const ty = y + tileH / 2 + fontSize * 0.34;
      return `<rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="5" fill="${fill}" stroke="${stroke}" stroke-width="1"/>
  <text x="${x + tileW / 2}" y="${ty.toFixed(1)}" text-anchor="middle" font-family="${MONO_FONT}" font-size="${fontSize}" font-weight="${d.count > 0 ? '700' : '500'}" fill="${textFill}">${d.dayOfMonth}</text>`;
    })
    .join('\n  ');

  const barX = 22;
  const barY = 240;
  const barW = 796;
  const barH = 10;
  const langs = metrics.languages.length ? metrics.languages : [];
  let cursor = barX;
  const barSegments = langs
    .map((lang, idx) => {
      const isLast = idx === langs.length - 1;
      const segW = isLast
        ? Math.max(2, barX + barW - cursor)
        : Math.max(4, Math.round((lang.pct / 100) * barW));
      const x = cursor;
      cursor += segW;
      return `<rect x="${x}" y="${barY}" width="${segW}" height="${barH}" fill="${lang.color}"/>`;
    })
    .join('');

  let legendX = 22;
  const legendMarkup = langs.length
    ? langs
        .map((lang) => {
          const text = `${lang.name} ${lang.pct.toFixed(1)}%`;
          const step = Math.ceil(estimateTextWidth(text, 10.5, true) + 28);
          const item = `<rect x="${legendX}" y="259" width="8" height="8" rx="2" fill="${lang.color}"/>
  <text x="${legendX + 13}" y="266.5" font-family="${MONO_FONT}" font-size="10.2" fill="#A1A1AA">${escapeXml(lang.name)} <tspan fill="#71717A">${escapeXml(`${lang.pct.toFixed(1)}%`)}</tspan></text>`;
          legendX += step;
          return item;
        })
        .join('\n  ')
    : `<text x="22" y="266.5" font-family="${MONO_FONT}" font-size="10.2" fill="#71717A">${escapeXml('No language data available')}</text>`;

  const curLabel = `${metrics.currentStreak} ${metrics.currentStreak === 1 ? 'day' : 'days'}`;
  const longLabel = `${metrics.longestStreak} ${metrics.longestStreak === 1 ? 'day' : 'days'}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="345" viewBox="0 0 840 345" role="img" aria-label="GitHub activity telemetry">
  ${glassDefs('tel')}
  <defs>
    <clipPath id="tel-lang-clip">
      <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="5"/>
    </clipPath>
  </defs>
  <rect x="0.5" y="0.5" width="839" height="344" rx="18" fill="#111114"/>
  <rect x="0.5" y="0.5" width="839" height="344" rx="18" fill="url(#tel-glass-top)"/>
  <line x1="18" y1="1.2" x2="822" y2="1.2" stroke="#FFFFFF" stroke-opacity="0.08" stroke-width="1"/>
  <rect x="0.5" y="0.5" width="839" height="344" rx="18" fill="none" stroke="#27272A" stroke-width="1"/>

  ${ICONS.pulse(22, 16.5, 16, '#FAFAFA')}
  <text x="45" y="29" font-family="${SANS_FONT}" font-size="14.5" font-weight="600" fill="#FAFAFA">${escapeXml('GitHub Activity')}</text>

  <rect x="716" y="13" width="102" height="22" rx="11" fill="#18181C" stroke="#27272A" stroke-width="1"/>
  <circle cx="729" cy="24" r="3" fill="#A1A1AA"/>
  <text x="738" y="27.5" font-family="${MONO_FONT}" font-size="10" font-weight="500" fill="#71717A">${escapeXml('Auto-synced')}</text>

  <line x1="22" y1="48" x2="818" y2="48" stroke="#27272A" stroke-width="1"/>

  ${statTiles}

  <rect x="454" y="60" width="364" height="150" rx="11" fill="#141418" stroke="#27272A" stroke-width="1"/>
  <text x="470" y="77" font-family="${MONO_FONT}" font-size="10" font-weight="600" letter-spacing="0.4" fill="#A1A1AA">${escapeXml('Last 21 days')}</text>
  <text x="802" y="77" text-anchor="end" font-family="${MONO_FONT}" font-size="9.5" fill="#71717A">${escapeXml(`${formatNumber(total21)} total`)}</text>
  ${dayHeaders}
  ${dayCells}

  <text x="22" y="232" font-family="${MONO_FONT}" font-size="10" font-weight="600" letter-spacing="0.4" fill="#A1A1AA">${escapeXml('Languages across repositories')}</text>
  <text x="818" y="232" text-anchor="end" font-family="${MONO_FONT}" font-size="9.5" fill="#71717A">${escapeXml(metrics.source === 'graphql' ? 'GraphQL live' : metrics.source === 'rest' ? 'REST live' : 'Synced snapshot')}</text>
  <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="5" fill="${TRACK_DARK}" stroke="#27272A" stroke-width="1"/>
  <g clip-path="url(#tel-lang-clip)">
    ${barSegments}
  </g>
  ${legendMarkup}

  <g>
    <rect x="22.5" y="280.5" width="391" height="47" rx="11" fill="#1C1C21"/>
    <rect x="22.5" y="280.5" width="391" height="47" rx="11" fill="url(#tel-featured-glass)"/>
    <line x1="36" y1="281.2" x2="400" y2="281.2" stroke="#FFFFFF" stroke-opacity="0.12" stroke-width="1"/>
    <rect x="22.5" y="280.5" width="391" height="47" rx="11" fill="none" stroke="#52525B" stroke-width="1"/>
    <rect x="34" y="289" width="30" height="30" rx="8" fill="#111114" stroke="#3F3F46" stroke-width="1"/>
    ${ICONS.flame(41.5, 296.5, 15, '#FAFAFA')}
    <text x="74" y="300" font-family="${MONO_FONT}" font-size="9.5" font-weight="600" letter-spacing="0.9" fill="#A1A1AA">${escapeXml('CURRENT STREAK')}</text>
    <text x="74" y="315" font-family="${SANS_FONT}" font-size="10.5" fill="#71717A">${escapeXml('Streak · Active days')}</text>
    <text x="398" y="310" text-anchor="end" font-family="${MONO_FONT}" font-size="18" font-weight="700" fill="#FAFAFA">${escapeXml(curLabel)}</text>
  </g>

  <g>
    <rect x="426.5" y="280.5" width="391" height="47" rx="11" fill="#141418"/>
    <rect x="426.5" y="280.5" width="391" height="47" rx="11" fill="url(#tel-tile-glass)"/>
    <rect x="426.5" y="280.5" width="391" height="47" rx="11" fill="none" stroke="#27272A" stroke-width="1"/>
    <rect x="438" y="289" width="30" height="30" rx="8" fill="#18181C" stroke="#27272A" stroke-width="1"/>
    ${ICONS.award(445.5, 296.5, 15, '#A1A1AA')}
    <text x="478" y="300" font-family="${MONO_FONT}" font-size="9.5" font-weight="600" letter-spacing="0.9" fill="#71717A">${escapeXml('LONGEST STREAK')}</text>
    <text x="478" y="315" font-family="${SANS_FONT}" font-size="10.5" fill="#52525B">${escapeXml('Personal record')}</text>
    <text x="802" y="310" text-anchor="end" font-family="${MONO_FONT}" font-size="18" font-weight="700" fill="#E4E4E7">${escapeXml(longLabel)}</text>
  </g>
</svg>
`;
}

function renderDivider() {
  const startX = 24;
  const endX = 816;
  const steps = 120;
  const midY = 12;
  const amp = 4.2;
  const periods = 4;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = startX + (endX - startX) * t;
    const y = midY + Math.sin(t * Math.PI * 2 * periods) * amp;
    pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(2)}`);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="24" viewBox="0 0 840 24" role="img" aria-label="Divider">
  <defs>
    <linearGradient id="div-wave" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#27272A" stop-opacity="0"/>
      <stop offset="18%" stop-color="#27272A" stop-opacity="1"/>
      <stop offset="50%" stop-color="#71717A" stop-opacity="1"/>
      <stop offset="82%" stop-color="#27272A" stop-opacity="1"/>
      <stop offset="100%" stop-color="#27272A" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <path d="${pts.join(' ')}" fill="none" stroke="url(#div-wave)" stroke-width="1.25" stroke-linecap="round"/>
</svg>
`;
}

function renderButton({ id, label, icon, inverted }) {
  const bg = inverted ? '#FAFAFA' : '#18181C';
  const fg = inverted ? '#09090B' : '#FAFAFA';
  const border = inverted ? '#FAFAFA' : '#27272A';
  const textW = estimateTextWidth(label, 12.5);
  const contentW = 14 + 8 + textW;
  const startX = (220 - contentW) / 2;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="44" viewBox="0 0 220 44" role="img" aria-label="${escapeXml(label)}">
  <defs>
    <linearGradient id="${id}-sheen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="${inverted ? '0.0' : '0.06'}"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect x="0.5" y="0.5" width="219" height="43" rx="22" fill="${bg}"/>
  <rect x="0.5" y="0.5" width="219" height="43" rx="22" fill="url(#${id}-sheen)"/>
  <rect x="0.5" y="0.5" width="219" height="43" rx="22" fill="none" stroke="${border}" stroke-width="1"/>
  ${ICONS[icon](Number(startX.toFixed(1)), 15, 14, fg)}
  <text x="${(startX + 22).toFixed(1)}" y="26.5" font-family="${SANS_FONT}" font-size="12.5" font-weight="600" fill="${fg}">${escapeXml(label)}</text>
</svg>
`;
}

async function main() {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });

  const [avatarDataUri, metrics] = await Promise.all([
    fetchAvatarDataUri(),
    fetchMetrics(),
  ]);

  const vniacStars = Object.prototype.hasOwnProperty.call(metrics.repoStars, 'vniac-plugin')
    ? metrics.repoStars['vniac-plugin']
    : null;
  const bloginStars = Object.prototype.hasOwnProperty.call(metrics.repoStars, 'blogin-plugin')
    ? metrics.repoStars['blogin-plugin']
    : null;

  const projects = [
    {
      file: 'proj-1.svg',
      icon: 'shield',
      title: 'VNIAC / BakiVF',
      description: 'Server-side packet anti-cheat engineered for Paper 1.21.x with zero movement checks.',
      language: 'Java',
      stars: vniacStars,
      fallbackStatus: 'Paper 1.21',
    },
    {
      file: 'proj-2.svg',
      icon: 'gauge',
      title: 'TITANBOOSTER & HyperX',
      description: 'Windows desktop utilities for latency reduction, system tuning, and clean diagnostics.',
      language: 'Electron · Rust',
      stars: null,
      fallbackStatus: 'Desktop',
    },
    {
      file: 'proj-3.svg',
      icon: 'box',
      title: 'BakiFs Client',
      description: 'Multi-version Minecraft PvP launcher and client ecosystem supporting 1.8.9–1.21.11.',
      language: 'Java · Fabric',
      stars: null,
      fallbackStatus: 'Launcher',
    },
    {
      file: 'proj-4.svg',
      icon: 'lock',
      title: 'BLOGIN & AntiXag',
      description: '2FA/AES-GCM authentication and packet-level anti-X-ray protection for survival servers.',
      language: 'Java',
      stars: bloginStars,
      fallbackStatus: 'Security',
    },
  ];

  const outputs = [
    ['hero.svg', renderHero(avatarDataUri)],
    ['bento-bio.svg', renderBentoBio()],
    ...projects.map((p, idx) => [p.file, renderProjectCard(p, idx + 1)]),
    ['telemetry.svg', renderTelemetry(metrics)],
    ['divider.svg', renderDivider()],
    ['btn-repos.svg', renderButton({ id: 'btn-repos', label: 'All Repositories', icon: 'folder', inverted: true })],
    ['btn-vniac.svg', renderButton({ id: 'btn-vniac', label: 'VNIAC Releases', icon: 'tag', inverted: false })],
  ];

  for (const [filename, content] of outputs) {
    fs.writeFileSync(new URL(filename, ASSETS_DIR), content, 'utf8');
  }

  console.log(
    `Generated ${outputs.length} SVGs | source=${metrics.source} | avatar=${avatarDataUri ? 'embedded' : 'monogram'} | stars=${metrics.starsEarned} | commits=${metrics.commitsThisYear} | repos=${metrics.publicRepos} | followers=${metrics.followers} | streak=${metrics.currentStreak}/${metrics.longestStreak}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
