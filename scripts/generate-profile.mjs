import fs from 'node:fs';

const USERNAME = 'taolaadminshopok1';
const ASSETS_DIR = new URL('../assets/', import.meta.url);
const SANS_FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO_FONT = "'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace";

// Strict Titanium Liquid-Glass contrast ramp
const RAMP = ['#161922', '#2A303E', '#4B5568', '#8B95A8', '#E2E8F0', '#FFFFFF'];
const LANG_COLORS = ['#FFFFFF', '#E2E8F0', '#8B95A8', '#4B5568', '#2A303E', '#161922'];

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
  const words = String(text ?? '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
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
  const num = Number(n);
  return (Number.isFinite(num) ? num : 0).toLocaleString('en-US');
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

function sheenKeyframes(name, startX, endX) {
  return `@keyframes ${name} {
  0%, 16% { transform: translateX(${startX}px); opacity: 0; }
  24% { opacity: 1; }
  62% { transform: translateX(${endX}px); opacity: 1; }
  72%, 100% { transform: translateX(${endX}px); opacity: 0; }
}`;
}

function cardSurfaceDefs(id, { w, h, rx = 18, spotlight = null, sheenOpacity = 0.07, dotGrid = false }) {
  return `
    <linearGradient id="${id}-surface" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0E1015"/>
      <stop offset="100%" stop-color="#12151C"/>
    </linearGradient>
    <linearGradient id="${id}-specular" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.22"/>
      <stop offset="42%" stop-color="#FFFFFF" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.04"/>
    </linearGradient>
    <linearGradient id="${id}-sheen-grad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="50%" stop-color="#FFFFFF" stop-opacity="${sheenOpacity}"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="${id}-tile-sheen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="${id}-streak-glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1D2230"/>
      <stop offset="100%" stop-color="#141822"/>
    </linearGradient>
    <linearGradient id="${id}-streak-border" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.07"/>
    </linearGradient>
    <clipPath id="${id}-clip">
      <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="${rx}"/>
    </clipPath>
    ${spotlight ? `
    <radialGradient id="${id}-spot" cx="${spotlight.cx}" cy="${spotlight.cy}" r="${spotlight.r}" fx="${spotlight.cx}" fy="${spotlight.cy}">
      <stop offset="0%" stop-color="#E2E8F0" stop-opacity="0.065"/>
      <stop offset="60%" stop-color="#E2E8F0" stop-opacity="0.018"/>
      <stop offset="100%" stop-color="#E2E8F0" stop-opacity="0"/>
    </radialGradient>` : ''}
    ${dotGrid ? `
    <pattern id="${id}-dots" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="0.95" fill="#646D7E"/>
    </pattern>
    <radialGradient id="${id}-dots-fade" cx="84%" cy="32%" r="48%" fx="84%" fy="32%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.52"/>
      <stop offset="55%" stop-color="#FFFFFF" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
    <mask id="${id}-dots-mask">
      <rect x="0" y="0" width="${w}" height="${h}" fill="url(#${id}-dots-fade)"/>
    </mask>` : ''}`;
}

function sheenOverlay(id, w, h, className) {
  const sweepW = Math.round(Math.max(120, w * 0.28));
  return `<g clip-path="url(#${id}-clip)">
    <g class="${className}">
      <polygon points="0,0 ${sweepW},0 ${sweepW - Math.round(h * 0.45)},${h} ${-Math.round(h * 0.45)},${h}" fill="url(#${id}-sheen-grad)"/>
    </g>
  </g>`;
}

const ICONS = {
  pin: (x, y, size = 13, color = '#A1A8B8') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></g>`,
  code: (x, y, size = 13, color = '#A1A8B8') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></g>`,
  user: (x, y, size = 13, color = '#A1A8B8') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></g>`,
  layers: (x, y, size = 16, color = '#FAFAFA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></g>`,
  sliders: (x, y, size = 16, color = '#FAFAFA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/></g>`,
  gamepad: (x, y, size = 15, color = '#E2E8F0') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><line x1="6" x2="10" y1="12" y2="12"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="15" x2="15.01" y1="13" y2="13"/><line x1="18" x2="18.01" y1="11" y2="11"/><rect width="20" height="12" x="2" y="6" rx="2"/></g>`,
  keyboard: (x, y, size = 15, color = '#E2E8F0') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M7 15h10"/></g>`,
  arrowUpRight: (x, y, size = 15, color = '#646D7E') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></g>`,
  star: (x, y, size = 13, color = '#A1A8B8') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></g>`,
  commit: (x, y, size = 13, color = '#A1A8B8') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.5"/><line x1="2" x2="8.5" y1="12" y2="12"/><line x1="15.5" x2="22" y1="12" y2="12"/></g>`,
  repo: (x, y, size = 13, color = '#A1A8B8') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></g>`,
  users: (x, y, size = 13, color = '#A1A8B8') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></g>`,
  flame: (x, y, size = 16, color = '#FAFAFA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></g>`,
  trophy: (x, y, size = 16, color = '#A1A8B8') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></g>`,
  folder: (x, y, size = 14, color = '#09090B') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></g>`,
  tag: (x, y, size = 14, color = '#FAFAFA') =>
    `<g transform="translate(${x},${y}) scale(${(size / 24).toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><circle cx="7.5" cy="7.5" r="0.8" fill="${color}" stroke="none"/></g>`,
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
        running = Math.round((curr - prev) / 86400000) === 1 ? running + 1 : 1;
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
  if (idx >= 0 && (Number(sorted[idx].count) || 0) === 0 && idx - 1 >= 0) {
    const todayMs = Date.parse(`${sorted[idx].date}T00:00:00Z`);
    const prevMs = Date.parse(`${sorted[idx - 1].date}T00:00:00Z`);
    if ((Number(sorted[idx - 1].count) || 0) > 0 && Math.round((todayMs - prevMs) / 86400000) === 1) {
      idx -= 1;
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
  if (maxCount <= 1) return 5;
  const ratio = count / maxCount;
  if (ratio >= 0.85) return 5;
  if (ratio >= 0.60) return 4;
  if (ratio >= 0.35) return 3;
  if (ratio >= 0.15) return 2;
  return 1;
}

function graphQLLevel(enumVal, count, maxCount) {
  switch (enumVal) {
    case 'FOURTH_QUARTILE': return 5;
    case 'THIRD_QUARTILE': return 4;
    case 'SECOND_QUARTILE': return 3;
    case 'FIRST_QUARTILE': return 2;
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

function buildSparkline12(allDays) {
  // Aggregate recent activity into 12 equal chronological buckets ending at the latest date.
  const pts = new Array(12).fill(0);
  if (!Array.isArray(allDays) || allDays.length === 0) return pts;
  const sorted = [...allDays].sort((a, b) => a.date.localeCompare(b.date));
  const endMs = Date.parse(`${sorted[sorted.length - 1].date}T00:00:00Z`);
  const spanDays = sorted.length >= 60 ? 84 : 24;
  const bucketDays = spanDays / 12;

  for (const d of sorted) {
    const ms = Date.parse(`${d.date}T00:00:00Z`);
    const daysAgo = (endMs - ms) / 86400000;
    if (daysAgo < 0 || daysAgo >= spanDays) continue;
    const idx = Math.min(11, Math.max(0, 11 - Math.floor(daysAgo / bucketDays)));
    pts[idx] += Number(d.count) || 0;
  }
  return pts;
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
    color: LANG_COLORS[idx] ?? LANG_COLORS[LANG_COLORS.length - 1],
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
    sparkline12: buildSparkline12(allDays),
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

  const todayIso = new Date().toISOString().slice(0, 10);
  const last21Days = buildDateWindow21(dayMap, todayIso);
  const allDays = [...dayMap.values()].sort((a, b) => a.date.localeCompare(b.date));
  const { currentStreak, longestStreak } = computeStreaks(allDays);

  return {
    source: 'rest',
    starsEarned,
    commitsThisYear,
    publicRepos: Number(user.public_repos) || ownRepos.length,
    followers: Number(user.followers) || 0,
    last21Days,
    sparkline12: buildSparkline12(last21Days),
    currentStreak,
    longestStreak,
    languages: computeTopLanguages(languageTotals),
    repoStars,
  };
}

function defaultMetrics() {
  const last21Days = buildDateWindow21(new Map());
  return {
    source: 'fallback',
    starsEarned: 0,
    commitsThisYear: 0,
    publicRepos: 0,
    followers: 0,
    last21Days,
    sparkline12: new Array(12).fill(0),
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

function buildSinePath(startX, endX, midY, amp, periods, steps = 96) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = startX + (endX - startX) * t;
    const y = midY + Math.sin(t * Math.PI * 2 * periods) * amp;
    pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(2)}`);
  }
  return pts.join(' ');
}

function buildOscilloscopePath(startX, endX, midY) {
  // Subtle modulated packet-telemetry waveform.
  const pts = [];
  const steps = 140;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = startX + (endX - startX) * t;
    const env = Math.sin(t * Math.PI) ** 0.75;
    const y =
      midY +
      env * (Math.sin(t * Math.PI * 2 * 7) * 5.2 + Math.sin(t * Math.PI * 2 * 15) * 1.4);
    pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(2)}`);
  }
  return pts.join(' ');
}

function renderHero(avatarDataUri) {
  const cx = 716;
  const cy = 110;
  const r = 54;
  const onlineX = Math.round(cx + r * 0.7071);
  const onlineY = Math.round(cy + r * 0.7071);

  const avatarMarkup = avatarDataUri
    ? `<clipPath id="hero-avatar-clip"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>
       <image href="${avatarDataUri}" x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#hero-avatar-clip)"/>`
    : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#151821"/>
       <line x1="${cx - 28}" y1="${cy}" x2="${cx + 28}" y2="${cy}" stroke="#262B36" stroke-width="1"/>
       <line x1="${cx}" y1="${cy - 28}" x2="${cx}" y2="${cy + 28}" stroke="#262B36" stroke-width="1"/>
       <text x="${cx}" y="${cy + 11}" text-anchor="middle" font-family="${SANS_FONT}" font-size="30" font-weight="700" letter-spacing="-1" fill="#FAFAFA">BC</text>`;

  const pills = [
    { icon: 'pin', label: 'Ho Chi Minh City, VN' },
    { icon: 'code', label: 'Java · Rust · C#' },
    { icon: 'user', label: 'Solo Developer' },
  ];

  let pillX = 34;
  const pillMarkup = pills
    .map((p) => {
      const w = Math.ceil(estimateTextWidth(p.label, 11.2) + 46);
      const x = pillX;
      pillX += w + 10;
      return `
  <g>
    <rect x="${x}" y="167" width="${w}" height="28" rx="14" fill="#151821" stroke="#262B36" stroke-width="1"/>
    <rect x="${x + 1}" y="168" width="${w - 2}" height="26" rx="13" fill="url(#hero-tile-sheen)"/>
    ${ICONS[p.icon](x + 11, 174.5, 13, '#A1A8B8')}
    <text x="${x + 29}" y="185" font-family="${SANS_FONT}" font-size="11.2" font-weight="500" fill="#E2E8F0">${escapeXml(p.label)}</text>
  </g>`;
    })
    .join('');

  const oscPath = buildOscilloscopePath(34, 520, 143);
  const oscHarmonic = buildSinePath(34, 520, 143, 3.2, 6, 96);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="220" viewBox="0 0 840 220" role="img" aria-label="BakiCode profile header">
  <style><![CDATA[
    ${sheenKeyframes('heroSheen', -260, 960)}
    @keyframes orbitCW {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    @keyframes orbitCCW {
      from { transform: rotate(360deg); }
      to { transform: rotate(0deg); }
    }
    @keyframes oscFlow {
      from { stroke-dashoffset: 0; }
      to { stroke-dashoffset: -120; }
    }
    @keyframes oscDrift {
      from { stroke-dashoffset: 0; }
      to { stroke-dashoffset: 96; }
    }
    @keyframes onlinePulse {
      0%, 100% { transform: scale(0.95); opacity: 0.72; }
      50% { transform: scale(1.65); opacity: 0; }
    }
    .hero-sheen { animation: heroSheen 8.2s ease-in-out infinite; }
    .orbit-cw { animation: orbitCW 24s linear infinite; }
    .orbit-ccw { animation: orbitCCW 36s linear infinite; }
    .osc-main { stroke-dasharray: 42 18; animation: oscFlow 3.4s linear infinite; }
    .osc-ghost { stroke-dasharray: 12 20; animation: oscDrift 6s linear infinite; }
    .online-ring { animation: onlinePulse 2.8s ease-out infinite; }
  ]]></style>
  <defs>
    ${cardSurfaceDefs('hero', {
      w: 840,
      h: 220,
      rx: 20,
      spotlight: { cx: '78%', cy: '38%', r: '46%' },
      sheenOpacity: 0.07,
      dotGrid: true,
    })}
    <linearGradient id="hero-osc-grad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#4B5568" stop-opacity="0.2"/>
      <stop offset="22%" stop-color="#8B95A8" stop-opacity="0.85"/>
      <stop offset="68%" stop-color="#FFFFFF" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="#4B5568" stop-opacity="0.1"/>
    </linearGradient>
    <radialGradient id="hero-avatar-glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#E2E8F0" stop-opacity="0.09"/>
      <stop offset="65%" stop-color="#E2E8F0" stop-opacity="0.02"/>
      <stop offset="100%" stop-color="#E2E8F0" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect x="0.5" y="0.5" width="839" height="219" rx="20" fill="url(#hero-surface)"/>
  <g clip-path="url(#hero-clip)">
    <rect x="0" y="0" width="840" height="220" fill="url(#hero-spot)"/>
    <rect x="0" y="0" width="840" height="220" fill="url(#hero-dots)" mask="url(#hero-dots-mask)"/>
  </g>
  ${sheenOverlay('hero', 840, 220, 'hero-sheen')}
  <rect x="0.5" y="0.5" width="839" height="219" rx="20" fill="none" stroke="url(#hero-specular)" stroke-width="1"/>

  <line x1="34" y1="44" x2="48" y2="44" stroke="#E2E8F0" stroke-width="1.2" stroke-opacity="0.6"/>
  <text x="56" y="47.5" font-family="${MONO_FONT}" font-size="10.5" font-weight="600" letter-spacing="2" fill="#646D7E">${escapeXml('BAKICODE // MADOEZ')}</text>
  <text x="34" y="92" font-family="${SANS_FONT}" font-size="38" font-weight="700" letter-spacing="-1.1" fill="#FAFAFA">${escapeXml('BakiCode')}</text>
  <text x="34" y="117" font-family="${SANS_FONT}" font-size="13.2" font-weight="400" fill="#A1A8B8">${escapeXml(truncate('Packet-Level Anti-Cheat · Windows Performance Tooling · Game Systems', 78))}</text>

  <line x1="34" y1="143" x2="520" y2="143" stroke="#262B36" stroke-width="1"/>
  <path d="${oscHarmonic}" fill="none" stroke="#4B5568" stroke-width="0.9" stroke-opacity="0.45" class="osc-ghost"/>
  <path d="${oscPath}" fill="none" stroke="url(#hero-osc-grad)" stroke-width="1.4" stroke-linecap="round" class="osc-main"/>
  <circle cx="520" cy="143" r="2.2" fill="#E2E8F0" fill-opacity="0.7"/>
  <text x="528" y="146" font-family="${MONO_FONT}" font-size="8.5" letter-spacing="0.9" fill="#646D7E">${escapeXml('PKT')}</text>

  ${pillMarkup}

  <circle cx="${cx}" cy="${cy}" r="94" fill="url(#hero-avatar-glow)"/>

  <g transform="translate(${cx},${cy})">
    <g class="orbit-cw">
      <circle cx="0" cy="0" r="78" fill="none" stroke="#2A303E" stroke-width="1" stroke-dasharray="14 8 2 8"/>
      <path d="M 0 -78 A 78 78 0 0 1 55.2 -55.2" fill="none" stroke="#E2E8F0" stroke-opacity="0.55" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M 0 78 A 78 78 0 0 1 -55.2 55.2" fill="none" stroke="#8B95A8" stroke-opacity="0.45" stroke-width="1.1" stroke-linecap="round"/>
      <circle cx="78" cy="0" r="2" fill="#E2E8F0"/>
      <circle cx="-78" cy="0" r="1.5" fill="#4B5568"/>
    </g>
    <g class="orbit-ccw">
      <circle cx="0" cy="0" r="66" fill="none" stroke="#4B5568" stroke-opacity="0.55" stroke-width="0.9" stroke-dasharray="4 10"/>
      <path d="M -66 0 A 66 66 0 0 1 -22.5 -62" fill="none" stroke="#FFFFFF" stroke-opacity="0.42" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M 66 0 A 66 66 0 0 1 22.5 62" fill="none" stroke="#8B95A8" stroke-opacity="0.4" stroke-width="1.1" stroke-linecap="round"/>
      <circle cx="0" cy="-66" r="1.6" fill="#E2E8F0"/>
    </g>
  </g>

  <circle cx="${cx}" cy="${cy}" r="58" fill="#07080A" stroke="#262B36" stroke-width="1"/>
  ${avatarMarkup}
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#FFFFFF" stroke-opacity="0.14" stroke-width="1"/>

  <g transform="translate(${onlineX},${onlineY})">
    <circle cx="0" cy="0" r="8.5" fill="#0E1015"/>
    <circle cx="0" cy="0" r="4.5" fill="none" stroke="#E2E8F0" stroke-width="1.2" class="online-ring"/>
    <circle cx="0" cy="0" r="4.2" fill="#FFFFFF"/>
  </g>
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
    const baseY = 69 + idx * 54;
    stackMarkup += `<text x="24" y="${baseY}" font-family="${MONO_FONT}" font-size="9.5" font-weight="600" letter-spacing="1.3" fill="#646D7E">${escapeXml(row.label)}</text>`;
    let px = 24;
    for (const item of row.items) {
      const pw = Math.ceil(estimateTextWidth(item, 11) + 20);
      stackMarkup += `
      <rect x="${px}" y="${baseY + 8}" width="${pw}" height="26" rx="7" fill="#151821" stroke="#262B36" stroke-width="1"/>
      <text x="${px + pw / 2}" y="${baseY + 25}" text-anchor="middle" font-family="${SANS_FONT}" font-size="11" font-weight="500" fill="#E2E8F0">${escapeXml(item)}</text>`;
      px += pw + 7;
    }
  });

  const loadoutRows = [
    { type: 'icon', icon: 'gamepad', label: 'GAMES', value: 'Minecraft PvP · CS2 · GTA V [SMF] · Delta Force' },
    { type: 'icon', icon: 'keyboard', label: 'LOADOUT', value: 'RX 6600 · Aula F75 · ATK X1 V2' },
    { type: 'eq', label: 'SOUNDTRACK', value: 'V-Pop · Late-Night Builds' },
  ];

  const loadoutMarkup = loadoutRows
    .map((row, idx) => {
      const y = 63 + idx * 55;
      const badgeInner =
        row.type === 'eq'
          ? `<g transform="translate(487,${y + 16})">
               <rect x="0" y="3" width="2.4" height="11" rx="1.2" fill="#E2E8F0" class="eq-b1"/>
               <rect x="4.5" y="0" width="2.4" height="14" rx="1.2" fill="#FFFFFF" class="eq-b2"/>
               <rect x="9" y="4" width="2.4" height="10" rx="1.2" fill="#A1A8B8" class="eq-b3"/>
               <rect x="13.5" y="2" width="2.4" height="12" rx="1.2" fill="#E2E8F0" class="eq-b4"/>
             </g>`
          : ICONS[row.icon](487.5, y + 17, 15, '#E2E8F0');
      return `
  <g>
    <rect x="470" y="${y}" width="346" height="49" rx="11" fill="#151821" stroke="#262B36" stroke-width="1"/>
    <rect x="471" y="${y + 1}" width="344" height="47" rx="10" fill="url(#bioL-tile-sheen)"/>
    <rect x="480" y="${y + 9.5}" width="30" height="30" rx="8" fill="#0E1015" stroke="#262B36" stroke-width="1"/>
    ${badgeInner}
    <text x="520" y="${y + 20}" font-family="${MONO_FONT}" font-size="9.2" font-weight="600" letter-spacing="1.1" fill="#646D7E">${escapeXml(row.label)}</text>
    <text x="520" y="${y + 36}" font-family="${SANS_FONT}" font-size="11.2" font-weight="500" fill="#E2E8F0">${escapeXml(truncate(row.value, 48))}</text>
  </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="240" viewBox="0 0 840 240" role="img" aria-label="Tech stack and off-duty loadout">
  <style><![CDATA[
    ${sheenKeyframes('bioSheenL', -180, 520)}
    ${sheenKeyframes('bioSheenR', -180, 480)}
    @keyframes eqPulse1 { 0%, 100% { transform: scaleY(0.38); } 50% { transform: scaleY(1); } }
    @keyframes eqPulse2 { 0%, 100% { transform: scaleY(0.95); } 45% { transform: scaleY(0.32); } }
    @keyframes eqPulse3 { 0%, 100% { transform: scaleY(0.45); } 55% { transform: scaleY(1); } }
    @keyframes eqPulse4 { 0%, 100% { transform: scaleY(0.82); } 40% { transform: scaleY(0.3); } }
    .bio-sheen-l { animation: bioSheenL 7.8s ease-in-out infinite; animation-delay: 0.8s; }
    .bio-sheen-r { animation: bioSheenR 8.6s ease-in-out infinite; animation-delay: 2.9s; }
    .eq-b1 { transform-box: fill-box; transform-origin: center bottom; animation: eqPulse1 1.15s ease-in-out infinite; }
    .eq-b2 { transform-box: fill-box; transform-origin: center bottom; animation: eqPulse2 0.92s ease-in-out infinite 0.15s; }
    .eq-b3 { transform-box: fill-box; transform-origin: center bottom; animation: eqPulse3 1.28s ease-in-out infinite 0.3s; }
    .eq-b4 { transform-box: fill-box; transform-origin: center bottom; animation: eqPulse4 1.04s ease-in-out infinite 0.08s; }
  ]]></style>
  <defs>
    ${cardSurfaceDefs('bioL', { w: 430, h: 240, rx: 18, sheenOpacity: 0.07 })}
    ${cardSurfaceDefs('bioR', { w: 394, h: 240, rx: 18, sheenOpacity: 0.07 })}
  </defs>

  <g>
    <rect x="0.5" y="0.5" width="429" height="239" rx="18" fill="url(#bioL-surface)"/>
    ${sheenOverlay('bioL', 430, 240, 'bio-sheen-l')}
    <rect x="0.5" y="0.5" width="429" height="239" rx="18" fill="none" stroke="url(#bioL-specular)" stroke-width="1"/>
    ${ICONS.layers(24, 18, 15, '#FAFAFA')}
    <text x="46" y="30" font-family="${SANS_FONT}" font-size="14" font-weight="600" fill="#FAFAFA">${escapeXml('Tech Stack')}</text>
    <rect x="344" y="16" width="62" height="20" rx="10" fill="#151821" stroke="#262B36" stroke-width="1"/>
    <text x="375" y="29.5" text-anchor="middle" font-family="${MONO_FONT}" font-size="9.5" fill="#A1A8B8">${escapeXml('13 tools')}</text>
    <line x1="24" y1="48" x2="406" y2="48" stroke="#262B36" stroke-width="1"/>
    ${stackMarkup}
  </g>

  <g transform="translate(446,0)">
    <rect x="0.5" y="0.5" width="393" height="239" rx="18" fill="url(#bioR-surface)"/>
    ${sheenOverlay('bioR', 394, 240, 'bio-sheen-r')}
    <rect x="0.5" y="0.5" width="393" height="239" rx="18" fill="none" stroke="url(#bioR-specular)" stroke-width="1"/>
  </g>
  ${ICONS.sliders(470, 18, 15, '#FAFAFA')}
  <text x="492" y="30" font-family="${SANS_FONT}" font-size="14" font-weight="600" fill="#FAFAFA">${escapeXml('Off-Duty & Loadout')}</text>
  <line x1="470" y1="48" x2="816" y2="48" stroke="#262B36" stroke-width="1"/>
  ${loadoutMarkup}
</svg>
`;
}

function projectAnimatedIcon(variant, id) {
  if (variant === 'packet') {
    return `<path d="M 10 22 L 15 22 L 17.5 14.5 L 21.5 29.5 L 25 18 L 27.5 22 L 34 22" fill="none" stroke="#4B5568" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.45"/>
    <path d="M 10 22 L 15 22 L 17.5 14.5 L 21.5 29.5 L 25 18 L 27.5 22 L 34 22" fill="none" stroke="#FAFAFA" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" class="pkt-wave"/>`;
  }
  if (variant === 'chart') {
    return `<line x1="11" y1="30" x2="33" y2="30" stroke="#4B5568" stroke-width="1.2" stroke-linecap="round"/>
    <line x1="11" y1="14" x2="11" y2="30" stroke="#4B5568" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M 12 27 L 17.5 23 L 22 25 L 27.5 17.5 L 32 14.5" fill="none" stroke="#8B95A8" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.55"/>
    <path d="M 12 27 L 17.5 23 L 22 25 L 27.5 17.5 L 32 14.5" fill="none" stroke="#FFFFFF" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" class="chart-draw"/>
    <circle cx="32" cy="14.5" r="2.1" fill="#FFFFFF" class="chart-dot"/>`;
  }
  if (variant === 'shield') {
    return `<defs>
      <clipPath id="${id}-shield-clip">
        <path d="M22 10 L32 14.2 V21.8 C32 28.4 27.6 32.8 22 34.8 C16.4 32.8 12 28.4 12 21.8 V14.2 Z"/>
      </clipPath>
      <linearGradient id="${id}-metal" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
        <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <path d="M22 10 L32 14.2 V21.8 C32 28.4 27.6 32.8 22 34.8 C16.4 32.8 12 28.4 12 21.8 V14.2 Z" fill="#0E1015" stroke="#E2E8F0" stroke-width="1.5" stroke-linejoin="round"/>
    <rect x="17" y="18.2" width="10" height="8" rx="1.5" fill="none" stroke="#A1A8B8" stroke-width="1.2"/>
    <line x1="17" y1="21.5" x2="27" y2="21.5" stroke="#A1A8B8" stroke-width="1.1"/>
    <g clip-path="url(#${id}-shield-clip)">
      <rect x="-10" y="8" width="14" height="30" fill="url(#${id}-metal)" transform="skewX(-18)" class="shield-sheen"/>
    </g>`;
  }
  return `<g transform="translate(22,22)">
    <circle cx="0" cy="0" r="10.5" fill="none" stroke="#E2E8F0" stroke-width="1.1" class="lock-halo"/>
  </g>
  <rect x="14.5" y="20.5" width="15" height="10.5" rx="2.2" fill="#0E1015" stroke="#FAFAFA" stroke-width="1.5"/>
  <path d="M17.5 20.5 V17 a4.5 4.5 0 0 1 9 0 v3.5" fill="none" stroke="#FAFAFA" stroke-width="1.5" stroke-linecap="round"/>
  <circle cx="22" cy="25.7" r="1.4" fill="#E2E8F0"/>`;
}

function renderProjectCard(project, index) {
  const id = `proj${index}`;
  const delay = (0.4 + index * 1.4).toFixed(1);
  const dur = (7.2 + index * 0.55).toFixed(2);
  const descLines = wrapLines(project.description, 56, 2);

  const langW = Math.ceil(estimateTextWidth(project.language, 10.2, true) + 32);
  const hasStars = typeof project.stars === 'number';
  const starText = hasStars ? formatNumber(project.stars) : '';
  const starW = hasStars ? Math.ceil(estimateTextWidth(starText, 10.2, true) + 30) : 0;

  const statusText = project.status;
  const statusHasDot = project.statusDot !== false;
  const statusW = Math.ceil(estimateTextWidth(statusText, 9.6, true) + (statusHasDot ? 28 : 18));
  const statusX = 394 - statusW;
  const starX = hasStars ? statusX - 8 - starW : 0;

  const dotColor = project.status === 'ACTIVE' ? '#FFFFFF' : project.status === 'IN DEV' ? '#8B95A8' : '#E2E8F0';
  const borderCol = project.status === 'ACTIVE' ? '#4B5568' : '#262B36';

  const descMarkup = descLines
    .map(
      (line, i) =>
        `<text x="18" y="${81 + i * 16}" font-family="${SANS_FONT}" font-size="11.6" font-weight="400" fill="#A1A8B8">${escapeXml(line)}</text>`,
    )
    .join('\n  ');

  const extraCss =
    project.variant === 'packet'
      ? `@keyframes pktFlow { from { stroke-dashoffset: 48; } to { stroke-dashoffset: 0; } }
    .pkt-wave { stroke-dasharray: 16 32; animation: pktFlow 2.1s linear infinite; }`
      : project.variant === 'chart'
        ? `@keyframes chartDraw { 0% { stroke-dashoffset: 40; opacity: 0.4; } 55% { stroke-dashoffset: 0; opacity: 1; } 85% { stroke-dashoffset: 0; opacity: 1; } 100% { stroke-dashoffset: 0; opacity: 0.35; } }
    @keyframes dotPop { 0%, 48% { opacity: 0; } 58%, 85% { opacity: 1; } 100% { opacity: 0; } }
    .chart-draw { stroke-dasharray: 40; animation: chartDraw 3.6s ease-in-out infinite; }
    .chart-dot { animation: dotPop 3.6s ease-in-out infinite; }`
        : project.variant === 'shield'
          ? `@keyframes shieldSweep { 0%, 28% { transform: translateX(-16px) skewX(-18deg); opacity: 0; } 40% { opacity: 1; } 72% { transform: translateX(48px) skewX(-18deg); opacity: 1; } 82%, 100% { transform: translateX(48px) skewX(-18deg); opacity: 0; } }
    .shield-sheen { animation: shieldSweep 4.2s ease-in-out infinite; }`
          : `@keyframes lockHalo { 0%, 100% { transform: scale(0.92); opacity: 0.48; } 50% { transform: scale(1.24); opacity: 0; } }
    .lock-halo { animation: lockHalo 2.6s ease-out infinite; }`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="412" height="146" viewBox="0 0 412 146" role="img" aria-label="${escapeXml(project.title)}">
  <style><![CDATA[
    ${sheenKeyframes(`${id}Sheen`, -170, 520)}
    @keyframes dotBreath {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.35; }
    }
    .${id}-sheen { animation: ${id}Sheen ${dur}s ease-in-out infinite; animation-delay: ${delay}s; }
    .status-dot-pulse { animation: dotBreath 2.2s ease-in-out infinite; }
    ${extraCss}
  ]]></style>
  <defs>
    ${cardSurfaceDefs(id, { w: 412, h: 146, rx: 18, sheenOpacity: 0.065 })}
  </defs>

  <rect x="0.5" y="0.5" width="411" height="145" rx="18" fill="url(#${id}-surface)"/>
  ${sheenOverlay(id, 412, 146, `${id}-sheen`)}
  <rect x="0.5" y="0.5" width="411" height="145" rx="18" fill="none" stroke="url(#${id}-specular)" stroke-width="1"/>

  <g transform="translate(18,16)">
    <rect x="0" y="0" width="44" height="44" rx="12" fill="#151821" stroke="#262B36" stroke-width="1"/>
    <rect x="1" y="1" width="42" height="42" rx="11" fill="url(#${id}-tile-sheen)"/>
    ${projectAnimatedIcon(project.variant, id)}
  </g>

  <text x="74" y="43" font-family="${SANS_FONT}" font-size="15" font-weight="600" letter-spacing="-0.25" fill="#FAFAFA">${escapeXml(truncate(project.title, 26))}</text>
  ${ICONS.arrowUpRight(378, 19, 15, '#646D7E')}

  ${descMarkup}

  <rect x="18" y="110" width="${langW}" height="22" rx="6" fill="#151821" stroke="#262B36" stroke-width="1"/>
  <circle cx="29" cy="121" r="2.7" fill="#8B95A8"/>
  <text x="38" y="124.5" font-family="${MONO_FONT}" font-size="10" font-weight="500" fill="#E2E8F0">${escapeXml(project.language)}</text>

  ${hasStars ? `
  <rect x="${starX}" y="110" width="${starW}" height="22" rx="11" fill="#151821" stroke="#262B36" stroke-width="1"/>
  ${ICONS.star(starX + 8.5, 114.5, 12, '#E2E8F0')}
  <text x="${starX + 24}" y="124.5" font-family="${MONO_FONT}" font-size="10" font-weight="600" fill="#FAFAFA">${escapeXml(starText)}</text>` : ''}

  <rect x="${statusX}" y="110" width="${statusW}" height="22" rx="11" fill="#151821" stroke="${borderCol}" stroke-width="1"/>
  ${statusHasDot ? `<circle cx="${statusX + 10.5}" cy="121" r="2.7" fill="${dotColor}" class="status-dot-pulse"/>` : ''}
  <text x="${statusHasDot ? statusX + 18 : statusX + statusW / 2}" y="124.5" ${statusHasDot ? '' : 'text-anchor="middle"'} font-family="${MONO_FONT}" font-size="9.2" font-weight="600" letter-spacing="0.6" fill="${dotColor}">${escapeXml(statusText)}</text>
</svg>
`;
}

function buildSparklinePaths(values, x, y, w, h) {
  const vals = Array.isArray(values) && values.length >= 2 ? values : new Array(12).fill(0);
  const maxVal = Math.max(1, ...vals);
  const pts = vals.map((v, i) => {
    const px = x + (i / (vals.length - 1)) * w;
    const py = y + h - (Math.max(0, Number(v) || 0) / maxVal) * (h - 3) - 1.5;
    return [px, py];
  });
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area = `${line} L${(x + w).toFixed(1)},${(y + h).toFixed(1)} L${x.toFixed(1)},${(y + h).toFixed(1)} Z`;
  const last = pts[pts.length - 1];
  return { line, area, lastX: last[0], lastY: last[1] };
}

function renderTelemetry(metrics) {
  const stats = [
    { label: 'Stars Earned', value: formatNumber(metrics.starsEarned), icon: 'star', spark: false },
    { label: 'Commits This Year', value: formatNumber(metrics.commitsThisYear), icon: 'commit', spark: true },
    { label: 'Public Repos', value: formatNumber(metrics.publicRepos), icon: 'repo', spark: false },
    { label: 'Followers', value: formatNumber(metrics.followers), icon: 'users', spark: false },
  ];

  const spark = buildSparklinePaths(metrics.sparkline12, 114, 34, 62, 26);

  const statTiles = stats
    .map((st, idx) => {
      const x = 22 + idx * 202;
      const y = 62;
      return `
  <g transform="translate(${x},${y})">
    <rect x="0" y="0" width="190" height="76" rx="12" fill="#151821" stroke="#262B36" stroke-width="1"/>
    <rect x="1" y="1" width="188" height="74" rx="11" fill="url(#tel-tile-sheen)"/>
    ${ICONS[st.icon](14, 14, 13, '#A1A8B8')}
    <text x="33" y="24.5" font-family="${SANS_FONT}" font-size="11" font-weight="500" fill="#A1A8B8">${escapeXml(st.label)}</text>
    <text x="14" y="59" font-family="${MONO_FONT}" font-size="25" font-weight="700" fill="#FAFAFA">${escapeXml(st.value)}</text>
    ${st.spark ? `
    <path d="${spark.area}" fill="url(#tel-spark-fill)" class="spark-area"/>
    <path d="${spark.line}" fill="none" stroke="#4B5568" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.6"/>
    <path d="${spark.line}" fill="none" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="spark-line"/>
    <circle cx="${spark.lastX.toFixed(1)}" cy="${spark.lastY.toFixed(1)}" r="2.3" fill="#FFFFFF" class="spark-dot"/>` : ''}
  </g>`;
    })
    .join('');

  // Calendar grid (left panel: x=22, y=152, w=390, h=191)
  const days = metrics.last21Days.length ? metrics.last21Days : buildDateWindow21(new Map());
  const firstWeekday = days[0].weekday;
  const numRows = Math.ceil((firstWeekday + days.length) / 7);
  const tileW = 46;
  const colGap = 6;
  const gridW = 7 * tileW + 6 * colGap;
  const gridX = 22 + Math.floor((390 - gridW) / 2);
  const tileH = numRows <= 3 ? 36 : 27;
  const rowGap = numRows <= 3 ? 7 : 5;
  const gridY = numRows <= 3 ? 204 : 202;
  const total21 = days.reduce((sum, d) => sum + (Number(d.count) || 0), 0);

  let latestActiveIdx = -1;
  for (let i = days.length - 1; i >= 0; i--) {
    if ((Number(days[i].count) || 0) > 0) {
      latestActiveIdx = i;
      break;
    }
  }
  const lastDate = days[days.length - 1]?.date;

  const dayHeaders = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
    .map((letter, col) => {
      const cx = gridX + col * (tileW + colGap) + tileW / 2;
      return `<text x="${cx}" y="193" text-anchor="middle" font-family="${MONO_FONT}" font-size="9.5" font-weight="600" fill="#646D7E">${letter}</text>`;
    })
    .join('');

  const dayCells = days
    .map((d, idx) => {
      const slot = firstWeekday + idx;
      const col = slot % 7;
      const row = Math.floor(slot / 7);
      const x = gridX + col * (tileW + colGap);
      const y = gridY + row * (tileH + rowGap);
      const isToday = d.date === lastDate;
      const isLatestActive = idx === latestActiveIdx;

      const lvl = Math.min(5, Math.max(0, Number(d.level) || 0));
      let fill = RAMP[0];
      let stroke = '#262B36';
      let textFill = '#646D7E';

      if (lvl === 5 || (isToday && d.count > 0)) {
        fill = RAMP[5];
        stroke = RAMP[5];
        textFill = '#07080A';
      } else if (lvl === 4) {
        fill = RAMP[4];
        stroke = RAMP[4];
        textFill = '#07080A';
      } else if (lvl === 3) {
        fill = RAMP[3];
        stroke = RAMP[3];
        textFill = '#07080A';
      } else if (lvl === 2) {
        fill = RAMP[2];
        stroke = RAMP[2];
        textFill = '#FAFAFA';
      } else if (lvl === 1) {
        fill = RAMP[1];
        stroke = '#384152';
        textFill = '#E2E8F0';
      } else if (isToday) {
        stroke = '#4B5568';
        textFill = '#A1A8B8';
      }

      const fontSize = numRows <= 3 ? 11 : 10;
      const ty = y + tileH / 2 + fontSize * 0.34;
      const pulseOutline = isLatestActive
        ? `<rect x="${x - 2}" y="${y - 2}" width="${tileW + 4}" height="${tileH + 4}" rx="7.5" fill="none" stroke="#FFFFFF" stroke-width="1.2" class="active-day-glow"/>`
        : '';

      return `${pulseOutline}<rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="1"/>
  <text x="${x + tileW / 2}" y="${ty.toFixed(1)}" text-anchor="middle" font-family="${MONO_FONT}" font-size="${fontSize}" font-weight="${d.count > 0 ? '700' : '500'}" fill="${textFill}">${d.dayOfMonth}</text>`;
    })
    .join('\n  ');

  // Languages panel (right top: x=426, y=152, w=392, h=106)
  const barX = 444;
  const barY = 188;
  const barW = 356;
  const barH = 11;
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

  const legendMarkup = langs.length
    ? langs
        .map((lang, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const lx = 444 + col * 184;
          const ly = 216 + row * 17;
          const maxCols = langs.length <= 2 ? 2 : 3;
          if (langs.length > 4) {
            const c3 = idx % maxCols;
            const r3 = Math.floor(idx / maxCols);
            const lx3 = 444 + c3 * 120;
            const ly3 = 218 + r3 * 18;
            return `<rect x="${lx3}" y="${ly3 - 7}" width="7" height="7" rx="2" fill="${lang.color}"/>
  <text x="${lx3 + 12}" y="${ly3}" font-family="${MONO_FONT}" font-size="9.5" fill="#E2E8F0">${escapeXml(truncate(lang.name, 10))} <tspan fill="#646D7E">${escapeXml(`${lang.pct.toFixed(1)}%`)}</tspan></text>`;
          }
          return `<rect x="${lx}" y="${ly - 7.5}" width="8" height="8" rx="2" fill="${lang.color}"/>
  <text x="${lx + 13}" y="${ly}" font-family="${MONO_FONT}" font-size="10" fill="#E2E8F0">${escapeXml(truncate(lang.name, 14))} <tspan fill="#646D7E">${escapeXml(`${lang.pct.toFixed(1)}%`)}</tspan></text>`;
        })
        .join('\n  ')
    : `<text x="444" y="220" font-family="${MONO_FONT}" font-size="10" fill="#646D7E">${escapeXml('No language data available')}</text>`;

  const sourceLabel =
    metrics.source === 'graphql' ? 'GRAPHQL LIVE' : metrics.source === 'rest' ? 'REST LIVE' : 'SNAPSHOT';
  const curLabel = `${metrics.currentStreak} ${metrics.currentStreak === 1 ? 'day' : 'days'}`;
  const longLabel = `${metrics.longestStreak} ${metrics.longestStreak === 1 ? 'day' : 'days'}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="365" viewBox="0 0 840 365" role="img" aria-label="GitHub activity telemetry">
  <style><![CDATA[
    ${sheenKeyframes('telSheen', -260, 960)}
    @keyframes pulseLine { from { stroke-dashoffset: 36; } to { stroke-dashoffset: 0; } }
    @keyframes syncDot { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
    @keyframes sparkDraw {
      0% { stroke-dashoffset: 160; }
      55%, 100% { stroke-dashoffset: 0; }
    }
    @keyframes sparkArea { 0%, 15% { opacity: 0.2; } 55%, 100% { opacity: 1; } }
    @keyframes sparkDot { 0%, 45% { opacity: 0.25; } 60%, 100% { opacity: 1; } }
    @keyframes activeDayPulse {
      0%, 100% { opacity: 0.72; }
      50% { opacity: 0.16; }
    }
    .tel-sheen { animation: telSheen 9.2s ease-in-out infinite; animation-delay: 1.8s; }
    .hdr-pulse { stroke-dasharray: 18 18; animation: pulseLine 2.4s linear infinite; }
    .sync-dot { animation: syncDot 2.1s ease-in-out infinite; }
    .spark-area { animation: sparkArea 3.8s ease-out infinite; }
    .spark-line { stroke-dasharray: 160; animation: sparkDraw 3.8s ease-out infinite; }
    .spark-dot { animation: sparkDot 3.8s ease-out infinite; }
    .active-day-glow { animation: activeDayPulse 2.4s ease-in-out infinite; }
  ]]></style>
  <defs>
    ${cardSurfaceDefs('tel', {
      w: 840,
      h: 365,
      rx: 20,
      spotlight: { cx: '22%', cy: '14%', r: '48%' },
      sheenOpacity: 0.06,
    })}
    <clipPath id="tel-lang-clip">
      <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="5.5"/>
    </clipPath>
    <linearGradient id="tel-spark-fill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#E2E8F0" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#E2E8F0" stop-opacity="0"/>
    </linearGradient>
  </defs>

  <rect x="0.5" y="0.5" width="839" height="364" rx="20" fill="url(#tel-surface)"/>
  <g clip-path="url(#tel-clip)">
    <rect x="0" y="0" width="840" height="365" fill="url(#tel-spot)"/>
  </g>
  ${sheenOverlay('tel', 840, 365, 'tel-sheen')}
  <rect x="0.5" y="0.5" width="839" height="364" rx="20" fill="none" stroke="url(#tel-specular)" stroke-width="1"/>

  <g transform="translate(22,16)">
    <path d="M0 9 h3.5 l2.2 -6 l3.6 12 l2.5 -6 H16" fill="none" stroke="#4B5568" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.45"/>
    <path d="M0 9 h3.5 l2.2 -6 l3.6 12 l2.5 -6 H16" fill="none" stroke="#FAFAFA" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="hdr-pulse"/>
  </g>
  <text x="46" y="29.5" font-family="${SANS_FONT}" font-size="14.5" font-weight="600" fill="#FAFAFA">${escapeXml('GitHub Activity')} <tspan font-family="${MONO_FONT}" font-size="11" font-weight="500" fill="#646D7E">${escapeXml('// Live Telemetry')}</tspan></text>

  <rect x="706" y="13.5" width="112" height="22" rx="11" fill="#151821" stroke="#262B36" stroke-width="1"/>
  <circle cx="719" cy="24.5" r="2.7" fill="#E2E8F0" class="sync-dot"/>
  <text x="728" y="28" font-family="${MONO_FONT}" font-size="9.5" font-weight="600" letter-spacing="0.8" fill="#A1A8B8">${escapeXml('AUTO-SYNCED')}</text>

  <line x1="22" y1="48" x2="818" y2="48" stroke="#262B36" stroke-width="1"/>

  ${statTiles}

  <rect x="22" y="152" width="390" height="191" rx="12" fill="#11141B" stroke="#262B36" stroke-width="1"/>
  <text x="39" y="172" font-family="${MONO_FONT}" font-size="9.8" font-weight="600" letter-spacing="1.1" fill="#A1A8B8">${escapeXml('LAST 21 DAYS')}</text>
  <text x="395" y="172" text-anchor="end" font-family="${MONO_FONT}" font-size="9.5" fill="#646D7E">${escapeXml(`${formatNumber(total21)} total`)}</text>
  ${dayHeaders}
  ${dayCells}

  <rect x="426" y="152" width="392" height="106" rx="12" fill="#151821" stroke="#262B36" stroke-width="1"/>
  <rect x="427" y="153" width="390" height="104" rx="11" fill="url(#tel-tile-sheen)"/>
  <text x="444" y="173" font-family="${MONO_FONT}" font-size="9.8" font-weight="600" letter-spacing="1.1" fill="#A1A8B8">${escapeXml('LANGUAGES')}</text>
  <text x="800" y="173" text-anchor="end" font-family="${MONO_FONT}" font-size="9" letter-spacing="0.6" fill="#646D7E">${escapeXml(sourceLabel)}</text>
  <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="5.5" fill="${RAMP[0]}" stroke="#262B36" stroke-width="1"/>
  <g clip-path="url(#tel-lang-clip)">
    ${barSegments}
  </g>
  ${legendMarkup}

  <g transform="translate(426,270)">
    <rect x="0.5" y="0.5" width="189" height="72" rx="12" fill="url(#tel-streak-glass)"/>
    <rect x="0.5" y="0.5" width="189" height="72" rx="12" fill="none" stroke="url(#tel-streak-border)" stroke-width="1"/>
    <rect x="14" y="14" width="26" height="26" rx="7" fill="#0E1015" stroke="#2A303E" stroke-width="1"/>
    ${ICONS.flame(19.5, 19.5, 15, '#FAFAFA')}
    <text x="48" y="25" font-family="${MONO_FONT}" font-size="8.8" font-weight="600" letter-spacing="0.9" fill="#A1A8B8">${escapeXml('CURRENT STREAK')}</text>
    <text x="48" y="37" font-family="${SANS_FONT}" font-size="9.8" fill="#646D7E">${escapeXml('Active run')}</text>
    <text x="14" y="61" font-family="${MONO_FONT}" font-size="18.5" font-weight="700" fill="#FAFAFA">${escapeXml(curLabel)}</text>
  </g>

  <g transform="translate(628,270)">
    <rect x="0.5" y="0.5" width="189" height="72" rx="12" fill="#151821"/>
    <rect x="0.5" y="0.5" width="189" height="72" rx="12" fill="url(#tel-tile-sheen)"/>
    <rect x="0.5" y="0.5" width="189" height="72" rx="12" fill="none" stroke="#262B36" stroke-width="1"/>
    <rect x="14" y="14" width="26" height="26" rx="7" fill="#0E1015" stroke="#262B36" stroke-width="1"/>
    ${ICONS.trophy(19.5, 19.5, 15, '#A1A8B8')}
    <text x="48" y="25" font-family="${MONO_FONT}" font-size="8.8" font-weight="600" letter-spacing="0.9" fill="#646D7E">${escapeXml('LONGEST STREAK')}</text>
    <text x="48" y="37" font-family="${SANS_FONT}" font-size="9.8" fill="#646D7E">${escapeXml('Best run')}</text>
    <text x="14" y="61" font-family="${MONO_FONT}" font-size="18.5" font-weight="700" fill="#E2E8F0">${escapeXml(longLabel)}</text>
  </g>
</svg>
`;
}

function renderDivider() {
  const wavePath = buildSinePath(20, 820, 14, 5, 4, 140);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="28" viewBox="0 0 840 28" role="img" aria-label="Divider">
  <style><![CDATA[
    @keyframes waveGlide {
      from { stroke-dashoffset: 0; }
      to { stroke-dashoffset: -240; }
    }
    .div-flow { stroke-dasharray: 140 100; animation: waveGlide 5.2s linear infinite; }
  ]]></style>
  <defs>
    <linearGradient id="div-base" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#262B36" stop-opacity="0"/>
      <stop offset="20%" stop-color="#262B36" stop-opacity="0.9"/>
      <stop offset="50%" stop-color="#4B5568" stop-opacity="0.9"/>
      <stop offset="80%" stop-color="#262B36" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#262B36" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="div-hi" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#E2E8F0" stop-opacity="0"/>
      <stop offset="25%" stop-color="#8B95A8" stop-opacity="0.85"/>
      <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.95"/>
      <stop offset="75%" stop-color="#8B95A8" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="#E2E8F0" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <path d="${wavePath}" fill="none" stroke="url(#div-base)" stroke-width="1" stroke-linecap="round"/>
  <path d="${wavePath}" fill="none" stroke="url(#div-hi)" stroke-width="1.3" stroke-linecap="round" class="div-flow"/>
</svg>
`;
}

function renderButton({ id, label, icon, inverted, delay }) {
  const bg = inverted ? '#F4F4F5' : '#151821';
  const fg = inverted ? '#09090B' : '#FAFAFA';
  const shimmerCol = inverted ? '#09090B' : '#FFFFFF';
  const shimmerOp = inverted ? '0.07' : '0.11';
  const textW = estimateTextWidth(label, 12.5);
  const contentW = 14 + 8 + textW;
  const startX = (220 - contentW) / 2;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="46" viewBox="0 0 220 46" role="img" aria-label="${escapeXml(label)}">
  <style><![CDATA[
    ${sheenKeyframes(`${id}Shim`, -90, 290)}
    .${id}-shim { animation: ${id}Shim 6.4s ease-in-out infinite; animation-delay: ${delay}s; }
  ]]></style>
  <defs>
    <clipPath id="${id}-clip">
      <rect x="0.5" y="0.5" width="219" height="45" rx="22.5"/>
    </clipPath>
    <linearGradient id="${id}-border" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="${inverted ? '0.6' : '0.22'}"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="${inverted ? '0.15' : '0.04'}"/>
    </linearGradient>
    <linearGradient id="${id}-shim-grad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${shimmerCol}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${shimmerCol}" stop-opacity="${shimmerOp}"/>
      <stop offset="100%" stop-color="${shimmerCol}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect x="0.5" y="0.5" width="219" height="45" rx="22.5" fill="${bg}"/>
  <g clip-path="url(#${id}-clip)">
    <g class="${id}-shim">
      <polygon points="0,0 64,0 44,46 -20,46" fill="url(#${id}-shim-grad)"/>
    </g>
  </g>
  <rect x="0.5" y="0.5" width="219" height="45" rx="22.5" fill="none" stroke="url(#${id}-border)" stroke-width="1"/>
  ${ICONS[icon](Number(startX.toFixed(1)), 16, 14, fg)}
  <text x="${(startX + 22).toFixed(1)}" y="27.5" font-family="${SANS_FONT}" font-size="12.5" font-weight="600" fill="${fg}">${escapeXml(label)}</text>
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
      variant: 'packet',
      title: 'VNIAC',
      description: 'Server-side packet anti-cheat engineered for Paper 1.21.x with zero movement checks.',
      language: 'Java',
      stars: vniacStars,
      status: 'ACTIVE',
      statusDot: true,
    },
    {
      file: 'proj-2.svg',
      variant: 'chart',
      title: 'HyperX',
      description: 'Windows desktop utility for latency reduction, system tuning, and clean diagnostics.',
      language: 'Rust · C#',
      stars: null,
      status: 'ACTIVE',
      statusDot: true,
    },
    {
      file: 'proj-3.svg',
      variant: 'shield',
      title: 'BakiFs Client',
      description: 'Multi-version Minecraft PvP launcher and client ecosystem supporting 1.8.9–1.21.11.',
      language: 'Java · Fabric',
      stars: null,
      status: 'IN DEV',
      statusDot: true,
    },
    {
      file: 'proj-4.svg',
      variant: 'lock',
      title: 'BLOGIN & AntiXag',
      description: '2FA/AES-GCM authentication and packet-level anti-X-ray protection for survival servers.',
      language: 'Java',
      stars: bloginStars,
      status: 'RELEASED',
      statusDot: false,
    },
  ];

  const outputs = [
    ['hero.svg', renderHero(avatarDataUri)],
    ['bento-bio.svg', renderBentoBio()],
    ...projects.map((p, idx) => [p.file, renderProjectCard(p, idx + 1)]),
    ['telemetry.svg', renderTelemetry(metrics)],
    ['divider.svg', renderDivider()],
    ['btn-repos.svg', renderButton({ id: 'btn-repos', label: 'All Repositories', icon: 'folder', inverted: true, delay: 0.4 })],
    ['btn-vniac.svg', renderButton({ id: 'btn-vniac', label: 'VNIAC Releases', icon: 'tag', inverted: false, delay: 2.2 })],
  ];

  for (const [filename, content] of outputs) {
    fs.writeFileSync(new URL(filename, ASSETS_DIR), content, 'utf8');
  }

  console.log(
    `Generated ${outputs.length} SVGs | source=${metrics.source} | avatar=${avatarDataUri ? 'embedded' : 'monogram'} | stars=${metrics.starsEarned} | commits=${metrics.commitsThisYear} | repos=${metrics.publicRepos} | followers=${metrics.followers} | streak=${metrics.currentStreak}/${metrics.longestStreak} | spark=${metrics.sparkline12.join(',')}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
