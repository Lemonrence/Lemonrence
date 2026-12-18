import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const ASSETS_DIR = resolve(ROOT, 'assets')
const USERNAME = process.env.GITHUB_USERNAME || 'Lemonrence'

const FONT_CANDIDATES = [
  resolve(ROOT, '..', '..', 'paper-blog', 'themes', 'default', 'fonts', 'newsreader-400-italic', 'font.woff2'),
  resolve(ASSETS_DIR, 'newsreader-400-italic.woff2'),
]

// Cohesive Miku Sea-Teal palette (Dark on #0d1117, Light on #ffffff)
const THEMES = {
  light: {
    ink: '#1f2328',
    muted: '#59636e',
    subtle: '#656d76',
    hairline: '#d8dee4',
    ruleBright: '#14b8ae',
    ruleMid: '#0a5954',
    langBright: '#14b8ae',
    langDim: '#0a5954',
    shadow: 'rgba(20, 28, 36, 0.07)',
    slab: { top: '#f6f8fa', left: '#eaeef2', right: '#dce3ea', edge: '#d1d9e0' },
    levels: [
      { top: ['#edf1f5', '#edf1f5'], left: ['#dfe5ec', '#dfe5ec'], right: ['#d1d9e2', '#d1d9e2'] },
      { top: ['#a4e3dd', '#7ed4cb'], left: ['#86d1ca', '#65bdb4'], right: ['#6abdb5', '#4fa79e'] },
      { top: ['#52c1b8', '#2da69d'], left: ['#3da8a0', '#218b83'], right: ['#2d8e87', '#18726b'] },
      { top: ['#1c988f', '#10766e'], left: ['#147f77', '#0b6059'], right: ['#0e6660', '#084c47'] },
      { top: ['#0f8a82', '#085953'], left: ['#0a6f68', '#064641'], right: ['#075650', '#043632'] },
    ],
  },
  dark: {
    ink: '#f0f6fc',
    muted: '#9198a1',
    subtle: '#7d8590',
    hairline: '#21262d',
    ruleBright: '#8cf7ee',
    ruleMid: '#236e69',
    langBright: '#8cf7ee',
    langDim: '#26827c',
    shadow: 'rgba(0, 0, 0, 0.34)',
    slab: { top: '#161b22', left: '#11161d', right: '#0c1016', edge: '#262d38' },
    levels: [
      { top: ['#222a35', '#222a35'], left: ['#192029', '#192029'], right: ['#131820', '#131820'] },
      { top: ['#257571', '#184f4c'], left: ['#1c5c59', '#123e3c'], right: ['#144745', '#0d2f2d'] },
      { top: ['#34aba3', '#217570'], left: ['#288c85', '#195c58'], right: ['#1e706a', '#124744'] },
      { top: ['#45d6cc', '#29968f'], left: ['#34b5ac', '#207a74'], right: ['#27918a', '#17615c'] },
      { top: ['#8cf7ee', '#45c7be'], left: ['#5ce1d6', '#33a39b'], right: ['#3ec2b7', '#24827b'] },
    ],
  },
}

const FALLBACK_LANGUAGES = [
  { name: 'Java', bytes: 1972023 },
  { name: 'C++', bytes: 319591 },
  { name: 'TypeScript', bytes: 196723 },
  { name: 'Vue', bytes: 133745 },
  { name: 'C', bytes: 91221 },
]

const SANS_STACK = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif"
const MONO_STACK = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
const SERIF_STACK = "'Newsreader', Georgia, 'Iowan Old Style', 'Times New Roman', serif"
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function findFontBase64() {
  for (const path of FONT_CANDIDATES) {
    if (existsSync(path)) {
      return readFileSync(path).toString('base64')
    }
  }
  return null
}

function buildMastheadSvg(mode, fontBase64) {
  const t = THEMES[mode]
  const fontRule = fontBase64
    ? `<style>
    @font-face {
      font-family: 'Newsreader';
      font-style: italic;
      font-weight: 400;
      src: url(data:font/woff2;base64,${fontBase64}) format('woff2');
    }
  </style>`
    : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 88" width="840" height="88" role="img" aria-label="Limerence">
  <defs>
    ${fontRule}
    <linearGradient id="mask-grad-${mode}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" />
      <stop offset="42%" stop-color="#ffffff" stop-opacity="0.48" />
      <stop offset="82%" stop-color="#ffffff" stop-opacity="0.12" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
    </linearGradient>
    <mask id="rule-mask-${mode}">
      <rect x="0" y="75" width="840" height="3" fill="url(#mask-grad-${mode})" />
    </mask>
    <linearGradient id="fade-rule-${mode}" x1="0" y1="0" x2="420" y2="0" gradientUnits="userSpaceOnUse" spreadMethod="repeat">
      <stop offset="0%" stop-color="${t.ruleBright}" />
      <stop offset="50%" stop-color="${t.ruleMid}" />
      <stop offset="100%" stop-color="${t.ruleBright}" />
      <animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="420 0" dur="2.8s" repeatCount="indefinite" />
    </linearGradient>
  </defs>
  <text x="0" y="56" font-family="${SERIF_STACK}" font-style="italic" font-size="54" font-weight="400" letter-spacing="-0.02em" fill="${t.ink}">Limerence</text>
  <rect x="0" y="76" width="840" height="1.5" fill="url(#fade-rule-${mode})" mask="url(#rule-mask-${mode})" />
</svg>
`
}

async function fetchProfileGraphql(username, token) {
  const query = `
    query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
              }
            }
          }
        }
        repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
          nodes {
            languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
              edges {
                size
                node {
                  name
                }
              }
            }
          }
        }
      }
    }
  `
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'lemonrence-profile-updater',
    },
    body: JSON.stringify({ query, variables: { login: username } }),
  })
  if (!res.ok) throw new Error(`GitHub GraphQL HTTP ${res.status}`)
  const json = await res.json()
  if (json.errors?.length) throw new Error(json.errors[0].message)
  const user = json.data?.user
  const cal = user?.contributionsCollection?.contributionCalendar
  if (!cal) throw new Error('Missing contributionCalendar')

  const days = []
  for (const week of cal.weeks) {
    for (const day of week.contributionDays) {
      days.push({ date: day.date, count: day.contributionCount })
    }
  }

  const langTotals = new Map()
  for (const repo of user.repositories?.nodes || []) {
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node?.name
      if (name) langTotals.set(name, (langTotals.get(name) || 0) + (edge.size || 0))
    }
  }

  return { total: cal.totalContributions, days, languages: rankLanguages(langTotals) }
}

async function fetchContributionsPublic(username) {
  const res = await fetch(`https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(username)}?y=last`, {
    headers: { 'User-Agent': 'lemonrence-profile-updater' },
  })
  if (!res.ok) throw new Error(`Public contributions API HTTP ${res.status}`)
  const json = await res.json()
  const days = (json.contributions || []).map(item => ({ date: item.date, count: Number(item.count) || 0 }))
  const total = typeof json.total?.lastYear === 'number'
    ? json.total.lastYear
    : days.reduce((acc, d) => acc + d.count, 0)
  return { total, days }
}

async function fetchLanguagesPublic(username) {
  const res = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100`, {
    headers: { 'User-Agent': 'lemonrence-profile-updater' },
  })
  if (!res.ok) throw new Error(`GitHub REST repos HTTP ${res.status}`)
  const repos = await res.json()
  const totals = new Map()
  const owned = repos.filter(repo => !repo.fork && repo.languages_url)
  await Promise.all(
    owned.map(async repo => {
      const r = await fetch(repo.languages_url, { headers: { 'User-Agent': 'lemonrence-profile-updater' } })
      if (!r.ok) return
      const map = await r.json()
      for (const [name, size] of Object.entries(map)) {
        totals.set(name, (totals.get(name) || 0) + Number(size || 0))
      }
    }),
  )
  return rankLanguages(totals)
}

function rankLanguages(totalsMap) {
  const entries = [...totalsMap.entries()]
    .map(([name, bytes]) => ({ name, bytes }))
    .filter(item => item.bytes > 0)
    .sort((a, b) => b.bytes - a.bytes)
  if (!entries.length) return computeLangPercents(FALLBACK_LANGUAGES)
  return computeLangPercents(entries.slice(0, 5), entries.reduce((sum, e) => sum + e.bytes, 0))
}

function computeLangPercents(items, explicitTotal) {
  const totalBytes = explicitTotal || items.reduce((sum, e) => sum + e.bytes, 0) || 1
  return items.slice(0, 5).map(item => ({
    name: item.name,
    bytes: item.bytes,
    pct: (item.bytes / totalBytes) * 100,
  }))
}

async function fetchProfileData() {
  const token = process.env.GITHUB_TOKEN
  if (token) {
    try {
      return await fetchProfileGraphql(USERNAME, token)
    } catch (err) {
      console.warn(`GraphQL fetch failed, falling back to public endpoints: ${err.message}`)
    }
  }
  const contrib = await fetchContributionsPublic(USERNAME)
  let languages
  try {
    languages = await fetchLanguagesPublic(USERNAME)
  } catch (err) {
    console.warn(`REST language fetch failed, using cached totals: ${err.message}`)
    languages = computeLangPercents(FALLBACK_LANGUAGES)
  }
  return { ...contrib, languages }
}

function computeStats(days, totalFromApi) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date))
  let total = typeof totalFromApi === 'number' ? totalFromApi : 0
  let activeDays = 0
  let longest = 0
  let run = 0

  for (const day of sorted) {
    if (typeof totalFromApi !== 'number') total += day.count
    if (day.count > 0) {
      activeDays++
      run++
      if (run > longest) longest = run
    } else {
      run = 0
    }
  }

  let current = 0
  let idx = sorted.length - 1
  if (idx >= 0 && sorted[idx].count === 0) {
    idx--
  }
  while (idx >= 0 && sorted[idx].count > 0) {
    current++
    idx--
  }

  return { sorted, total, activeDays, longestStreak: longest, currentStreak: current }
}

function buildCalendarWeeks(sortedDays) {
  if (!sortedDays.length) return []
  const weeks = []
  let currentWeek = new Array(7).fill(null)

  for (const entry of sortedDays) {
    const dt = new Date(`${entry.date}T00:00:00Z`)
    const weekday = dt.getUTCDay()
    if (weekday === 0 && currentWeek.some(Boolean)) {
      weeks.push(currentWeek)
      currentWeek = new Array(7).fill(null)
    }
    currentWeek[weekday] = entry
  }
  if (currentWeek.some(Boolean)) {
    weeks.push(currentWeek)
  }
  return weeks.slice(-53)
}

function colorLevel(count, maxDayCount) {
  if (count <= 0) return 0
  const ratio = count / Math.max(maxDayCount, 1)
  if (ratio <= 0.16) return 1
  if (ratio <= 0.4) return 2
  if (ratio <= 0.72) return 3
  return 4
}

function buildPillar(cx, cy, h, rx, ry, mode, level, animate) {
  const f = v => v.toFixed(1)
  const pt = (x, y) => `${f(x)},${f(y)}`

  const baseH = 2.6
  const ty = cy - h
  const ty0 = cy - baseH

  const tTop = pt(cx, ty - ry)
  const tRight = pt(cx + rx, ty)
  const tBottom = pt(cx, ty + ry)
  const tLeft = pt(cx - rx, ty)

  const bRight = pt(cx + rx, cy)
  const bBottom = pt(cx, cy + ry)
  const bLeft = pt(cx - rx, cy)

  const topPts = `${tTop} ${tRight} ${tBottom} ${tLeft}`
  const leftPts = `${tLeft} ${tBottom} ${bBottom} ${bLeft}`
  const rightPts = `${tBottom} ${tRight} ${bRight} ${bBottom}`

  const fillTop = `url(#p-${mode}-${level}-top)`
  const fillLeft = `url(#p-${mode}-${level}-left)`
  const fillRight = `url(#p-${mode}-${level}-right)`

  if (!animate) {
    return `<polygon points="${topPts}" fill="${fillTop}"/><polygon points="${leftPts}" fill="${fillLeft}"/><polygon points="${rightPts}" fill="${fillRight}"/>`
  }

  const tTop0 = pt(cx, ty0 - ry)
  const tRight0 = pt(cx + rx, ty0)
  const tBottom0 = pt(cx, ty0 + ry)
  const tLeft0 = pt(cx - rx, ty0)

  const topPts0 = `${tTop0} ${tRight0} ${tBottom0} ${tLeft0}`
  const leftPts0 = `${tLeft0} ${tBottom0} ${bBottom} ${bLeft}`
  const rightPts0 = `${tBottom0} ${tRight0} ${bRight} ${bBottom}`

  const anim = (fromPts, toPts) =>
    `<animate attributeName="points" from="${fromPts}" to="${toPts}" dur="0.85s" begin="0.05s" calcMode="spline" keyTimes="0;1" keySplines="0.22 1 0.36 1" fill="freeze"/>`

  return `<polygon points="${topPts}" fill="${fillTop}">${anim(topPts0, topPts)}</polygon><polygon points="${leftPts}" fill="${fillLeft}">${anim(leftPts0, leftPts)}</polygon><polygon points="${rightPts}" fill="${fillRight}">${anim(rightPts0, rightPts)}</polygon>`
}

function buildPillarGradientDefs(mode, levels) {
  const defs = []
  levels.forEach((pal, level) => {
    for (const face of ['top', 'left', 'right']) {
      const [bright, dim] = pal[face]
      const animated = level > 0 && bright !== dim
      const animTag = animated
        ? `<animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="360 120" dur="4.2s" repeatCount="indefinite"/>`
        : ''
      defs.push(
        `<linearGradient id="p-${mode}-${level}-${face}" x1="0" y1="0" x2="360" y2="120" gradientUnits="userSpaceOnUse" spreadMethod="repeat"><stop offset="0%" stop-color="${bright}"/><stop offset="50%" stop-color="${dim}"/><stop offset="100%" stop-color="${bright}"/>${animTag}</linearGradient>`,
      )
    }
  })
  return defs.join('\n    ')
}

function shortLangName(name) {
  if (name === 'TypeScript') return 'TS'
  if (name === 'JavaScript') return 'JS'
  return name
}

function buildLanguageChart(mode, languages, t) {
  const titleY = 416
  const baseY = 534
  const maxH = 88
  const colW = 22
  const colPitch = 48
  const startX = 8
  const baseW = 236
  const opacities = [1, 0.8, 0.64, 0.52, 0.42]
  const maxPct = Math.max(...languages.map(l => l.pct), 1)

  const defs = `
    <clipPath id="lang-clip-${mode}">
      <rect x="0" y="${titleY}" width="${baseW}" height="${baseY - titleY}" />
    </clipPath>
    <linearGradient id="lang-base-${mode}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${t.hairline}" stop-opacity="0.95" />
      <stop offset="78%" stop-color="${t.hairline}" stop-opacity="0.55" />
      <stop offset="100%" stop-color="${t.hairline}" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="lang-fade-${mode}" x1="0" y1="0" x2="0" y2="120" gradientUnits="userSpaceOnUse" spreadMethod="repeat">
      <stop offset="0%" stop-color="${t.langBright}" />
      <stop offset="50%" stop-color="${t.langDim}" />
      <stop offset="100%" stop-color="${t.langBright}" />
      <animateTransform attributeName="gradientTransform" type="translate" from="0 120" to="0 0" dur="3.0s" repeatCount="indefinite" />
    </linearGradient>`

  const cols = []
  const labels = []

  languages.forEach((lang, idx) => {
    const x = startX + idx * colPitch
    const cx = x + colW / 2
    const h = Math.max(10, Math.pow(lang.pct / maxPct, 0.72) * maxH)
    const topY = baseY - h
    const opacity = opacities[idx] ?? 0.42
    const begin = (idx * 0.06).toFixed(2)

    cols.push(
      `<rect x="${x}" y="${topY.toFixed(1)}" width="${colW}" height="${h.toFixed(1)}" rx="2" fill="url(#lang-fade-${mode})" fill-opacity="${opacity}">
        <animate attributeName="y" from="${baseY}" to="${topY.toFixed(1)}" dur="0.75s" begin="${begin}s" calcMode="spline" keyTimes="0;1" keySplines="0.22 1 0.36 1" fill="freeze" />
        <animate attributeName="height" from="0" to="${h.toFixed(1)}" dur="0.75s" begin="${begin}s" calcMode="spline" keyTimes="0;1" keySplines="0.22 1 0.36 1" fill="freeze" />
      </rect>`,
    )

    labels.push(
      `<text x="${cx}" y="${(topY - 7).toFixed(1)}" text-anchor="middle" font-family="${MONO_STACK}" font-size="10" fill="${t.subtle}">${lang.pct.toFixed(1)}%</text>
    <text x="${cx}" y="${baseY + 16}" text-anchor="middle" font-family="${SANS_STACK}" font-size="11" font-weight="500" fill="${t.muted}">${shortLangName(lang.name)}</text>`,
    )
  })

  return {
    defs,
    markup: `<text x="0" y="${titleY}" font-family="${SANS_STACK}" font-size="11.5" fill="${t.muted}">Languages</text>
    <g clip-path="url(#lang-clip-${mode})">
      ${cols.join('\n      ')}
    </g>
    <rect x="0" y="${baseY}" width="${baseW}" height="1" fill="url(#lang-base-${mode})" />
    ${labels.join('\n    ')}`,
  }
}

function buildActivitySvg(mode, stats, languages) {
  const t = THEMES[mode]
  const weeks = buildCalendarWeeks(stats.sorted)
  const W = weeks.length || 53
  const maxDayCount = Math.max(
    1,
    ...weeks.flatMap(wk => wk.map(day => (day ? day.count : 0))),
  )

  // True 30-degree isometric projection: atan(6.15 / 10.65) = 30.00 deg
  const ux = 10.65
  const uy = 6.15
  const rx = 4.75
  const ry = 2.74
  const originX = 192
  const originY = 178
  const maxRise = 67
  const baseH = 2.6

  const proj = (w, d, z = 0) => `${(originX + (w - d) * ux).toFixed(1)},${(originY + (w + d) * uy + z).toFixed(1)}`

  // Solid 10px 3D architectural base deck slab
  const wMin = -0.65
  const wMax = W - 1 + 0.65
  const dMin = -0.65
  const dMax = 6.65
  const slabThickness = 10

  const slabShadow = `${proj(wMin, dMin, 15)} ${proj(wMax, dMin, 15)} ${proj(wMax, dMax, 15)} ${proj(wMin, dMax, 15)}`
  const slabTop = `${proj(wMin, dMin, 0)} ${proj(wMax, dMin, 0)} ${proj(wMax, dMax, 0)} ${proj(wMin, dMax, 0)}`
  const slabLeft = `${proj(wMin, dMax, 0)} ${proj(wMax, dMax, 0)} ${proj(wMax, dMax, slabThickness)} ${proj(wMin, dMax, slabThickness)}`
  const slabRight = `${proj(wMax, dMin, 0)} ${proj(wMax, dMax, 0)} ${proj(wMax, dMax, slabThickness)} ${proj(wMax, dMin, slabThickness)}`

  const pillars = []
  for (let w = 0; w < W; w++) {
    const week = weeks[w] || []
    for (let d = 0; d < 7; d++) {
      const entry = week[d]
      if (!entry) continue
      const count = entry.count
      const cx = originX + (w - d) * ux
      const cy = originY + (w + d) * uy
      const h = count > 0 ? 7 + Math.pow(count / maxDayCount, 0.72) * maxRise : baseH
      const level = colorLevel(count, maxDayCount)
      pillars.push(buildPillar(cx, cy, h, rx, ry, mode, level, count > 0))
    }
  }

  // Month labels placed along unobstructed front-left/bottom-right edge of the base slab (d = 8.5)
  const monthLabels = []
  let lastMonth = -1
  let lastLabelWeek = -99
  for (let w = 0; w < W; w++) {
    const firstValid = (weeks[w] || []).find(Boolean)
    if (!firstValid) continue
    const month = Number(firstValid.date.slice(5, 7)) - 1
    if (month !== lastMonth && w - lastLabelWeek >= 3) {
      lastMonth = month
      lastLabelWeek = w
      const lx = originX + (w - 8.5) * ux
      const ly = originY + (w + 8.5) * uy
      monthLabels.push(
        `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-family="${MONO_STACK}" font-size="10.5" fill="${t.subtle}">${MONTHS[month]}</text>`,
      )
    } else if (month !== lastMonth) {
      lastMonth = month
    }
  }

  const dayUnit = n => (n === 1 ? 'day' : 'days')
  const columns = [
    { x: 0, label: 'Contributions (1y)', value: stats.total.toLocaleString('en-US'), unit: '' },
    { x: 218, label: 'Active days', value: String(stats.activeDays), unit: dayUnit(stats.activeDays) },
    { x: 436, label: 'Longest streak', value: String(stats.longestStreak), unit: dayUnit(stats.longestStreak) },
    { x: 654, label: 'Current streak', value: String(stats.currentStreak), unit: dayUnit(stats.currentStreak) },
  ]

  const statsMarkup = columns
    .map(col => {
      const unitSpan = col.unit
        ? `<tspan dx="5" font-size="12.5" font-weight="400" fill="${t.muted}">${col.unit}</tspan>`
        : ''
      return `<text x="${col.x}" y="16" font-family="${SANS_STACK}" font-size="11.5" fill="${t.muted}">${col.label}</text>
  <text x="${col.x}" y="50" font-family="${SANS_STACK}" font-size="26" font-weight="600" letter-spacing="-0.02em" fill="${t.ink}">${col.value}${unitSpan}</text>`
    })
    .join('\n  ')

  const langChart = buildLanguageChart(mode, languages, t)
  const updatedDate = stats.sorted[stats.sorted.length - 1]?.date || new Date().toISOString().slice(0, 10)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 580" width="840" height="580" role="img" aria-label="GitHub 3D contribution landscape, stats, and languages for ${USERNAME}">
  <defs>
    <linearGradient id="div-${mode}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${t.hairline}" stop-opacity="0.95" />
      <stop offset="70%" stop-color="${t.hairline}" stop-opacity="0.45" />
      <stop offset="100%" stop-color="${t.hairline}" stop-opacity="0" />
    </linearGradient>
    ${buildPillarGradientDefs(mode, t.levels)}
    ${langChart.defs}
  </defs>

  ${statsMarkup}

  <rect x="0" y="74" width="840" height="1" fill="url(#div-${mode})" />

  <text x="0" y="98" font-family="${SANS_STACK}" font-size="11.5" fill="${t.muted}">Contribution landscape</text>
  <text x="840" y="98" text-anchor="end" font-family="${MONO_STACK}" font-size="11" fill="${t.subtle}">Updated ${updatedDate}</text>

  <g>
    <polygon points="${slabShadow}" fill="${t.shadow}" />
    <polygon points="${slabTop}" fill="${t.slab.top}" stroke="${t.slab.edge}" stroke-width="0.8" />
    <polygon points="${slabLeft}" fill="${t.slab.left}" />
    <polygon points="${slabRight}" fill="${t.slab.right}" />
  </g>

  <g>
    ${pillars.join('\n    ')}
  </g>

  <g>
    ${monthLabels.join('\n    ')}
  </g>

  <g>
    ${langChart.markup}
  </g>
</svg>
`
}

async function main() {
  mkdirSync(ASSETS_DIR, { recursive: true })
  const withMasthead = process.argv.includes('--masthead')

  if (withMasthead) {
    const fontBase64 = findFontBase64()
    if (!fontBase64) {
      console.warn('Warning: Newsreader italic font.woff2 not found; masthead will fall back to Georgia.')
    }
    writeFileSync(resolve(ASSETS_DIR, 'masthead-light.svg'), buildMastheadSvg('light', fontBase64), 'utf8')
    writeFileSync(resolve(ASSETS_DIR, 'masthead-dark.svg'), buildMastheadSvg('dark', fontBase64), 'utf8')
    console.log('Generated flowing Fade masthead-light.svg and masthead-dark.svg')
  }

  const raw = await fetchProfileData()
  const stats = computeStats(raw.days, raw.total)
  writeFileSync(resolve(ASSETS_DIR, 'activity-light.svg'), buildActivitySvg('light', stats, raw.languages), 'utf8')
  writeFileSync(resolve(ASSETS_DIR, 'activity-dark.svg'), buildActivitySvg('dark', stats, raw.languages), 'utf8')
  console.log(
    `Generated 3D Fade activity SVGs (total=${stats.total}, activeDays=${stats.activeDays}, longest=${stats.longestStreak}, current=${stats.currentStreak}, langs=${raw.languages.map(l => `${l.name}:${l.pct.toFixed(1)}%`).join(', ')})`,
  )
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
