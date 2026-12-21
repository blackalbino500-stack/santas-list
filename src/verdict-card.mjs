const WIDTH = 1200
const HEIGHT = 630

function escapeXml(value) {
  return String(value).replace(/[<>&'"]/g, (character) => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    "'": '&apos;',
    '"': '&quot;',
  })[character] ?? character)
}

function normalizeWebsiteUrl(value) {
  return String(value ?? '').trim().replace(/@+$/, '').replace(/\/+$/, '')
}

function wrapText(value, maxLength) {
  const words = String(value).trim().split(/\s+/)
  const lines = []
  let line = ''

  for (const word of words) {
    if (!word) continue
    if (line && `${line} ${word}`.length > maxLength) {
      lines.push(line)
      line = word
    } else {
      line = line ? `${line} ${word}` : word
    }
  }
  if (line) lines.push(line)
  return lines
}

function createRudySvg() {
  return `<g transform="translate(1030 323) scale(1.05)">
    <path d="M-25 -60 Q-58 -100 -72 -72 M-48 -83 L-68 -98 M-53 -78 L-79 -80 M25 -60 Q58 -100 72 -72 M48 -83 L68 -98 M53 -78 L79 -80" fill="none" stroke="#17372e" stroke-width="9" stroke-linecap="round"/>
    <path d="M-67 -24 Q-98 -50 -104 -29 Q-98 -4 -69 1 M67 -24 Q98 -50 104 -29 Q98 -4 69 1" fill="#c88958" stroke="#17372e" stroke-width="4"/>
    <ellipse cx="0" cy="0" rx="72" ry="78" fill="#bd8357" stroke="#17372e" stroke-width="5"/>
    <ellipse cx="-25" cy="-7" rx="7" ry="10" fill="#17372e"/><ellipse cx="25" cy="-7" rx="7" ry="10" fill="#17372e"/>
    <ellipse cx="0" cy="32" rx="43" ry="29" fill="#f3e8d1" stroke="#17372e" stroke-width="4"/>
    <circle cx="0" cy="14" r="13" fill="#b93231" stroke="#17372e" stroke-width="3"/>
    <path d="M-65 56 Q0 83 65 56 L56 78 Q0 101 -56 78Z" fill="#b93231" stroke="#17372e" stroke-width="4"/>
    <path d="M28 66 L50 65 L46 88 L25 82Z" fill="#d9b866" stroke="#17372e" stroke-width="3"/>
  </g>`
}

export function createVerdictSvg(result, websiteUrl) {
  const personalityReason = wrapText(result.personality.reason, 61)
  const reasonLines = personalityReason.map((line, index) =>
    `<text x="635" y="${260 + index * 17}" text-anchor="middle" class="reason">${escapeXml(line)}</text>`,
  ).join('')
  const cleanUrl = normalizeWebsiteUrl(websiteUrl)
  const url = escapeXml(cleanUrl)
  const score = result.score === null ? '—' : String(result.score)
  const scoreArc = result.score === null ? 0 : (result.score / 100) * 659.7
  const scoreParts = result.scoreBreakdown
    ? [
      ['NEUTRAL BASE', result.scoreBreakdown.neutralStartingPoints],
      ['SWAPS', result.scoreBreakdown.swapActivity],
      ['NFT', result.scoreBreakdown.nftActivity],
      ['STAKING', result.scoreBreakdown.stakingActivity],
      ['VARIETY', result.scoreBreakdown.categoryVariety],
    ]
    : []
  const scoreTiles = scoreParts.map(([label, points], index) => {
    const x = 405 + index * 94
    return `<g>
      <rect x="${x}" y="346" width="86" height="55" rx="5" fill="#f4f0e6" stroke="#d9b866" stroke-width="1.5"/>
      <text x="${x + 43}" y="366" text-anchor="middle" class="tile-label">${label}</text>
      <text x="${x + 43}" y="388" text-anchor="middle" class="tile-value">+${points}</text>
    </g>`
  }).join('')
  const metrics = [
    ['SAMPLE', `${result.metrics.analyzedTransactions}/${result.sampleLimit}`],
    ['SWAPS', result.metrics.swapTransactions],
    ['NFT', result.metrics.nftTransactions],
    ['STAKING', result.metrics.stakingTransactions],
    ['TRANSFERS', result.metrics.transferTransactions],
  ]
  const metricTiles = metrics.map(([label, value], index) => {
    const x = 405 + index * 94
    return `<g>
      <rect x="${x}" y="427" width="86" height="48" rx="4" fill="#fffdf7" stroke="#17372e" stroke-opacity=".18"/>
      <text x="${x + 43}" y="445" text-anchor="middle" class="metric-label">${label}</text>
      <text x="${x + 43}" y="464" text-anchor="middle" class="metric-value">${value}</text>
    </g>`
  }).join('')
  const confidenceReason = wrapText(result.confidence.reason, 68)
    .slice(0, 2)
    .map((line, index) =>
      `<text x="635" y="${500 + index * 13}" text-anchor="middle" class="confidence-note">${escapeXml(line)}</text>`,
    ).join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
    <rect width="${WIDTH}" height="${HEIGHT}" fill="#f4f0e6"/>
    <rect x="24" y="22" width="1152" height="586" rx="13" fill="#fbf8ef" stroke="#17372e" stroke-width="2"/>
    <rect x="39" y="37" width="1122" height="556" rx="8" fill="none" stroke="#d9b866" stroke-width="1.5"/>
    <path d="M55 105H1145" stroke="#17372e" stroke-opacity=".2"/>
    <text x="600" y="73" text-anchor="middle" class="brand">✳ SANTA’S LIST</text>
    <text x="600" y="94" text-anchor="middle" class="archive">NORTH POLE ARCHIVES · ON-CHAIN VERDICT</text>
    <text x="635" y="145" text-anchor="middle" class="verdict">${escapeXml(result.personality.verdict)}</text>
    <text x="635" y="187" text-anchor="middle" class="title">${escapeXml(result.personality.name)}</text>
    <text x="635" y="213" text-anchor="middle" class="label">${escapeXml(result.personality.label)}</text>
    ${createRudySvg()}
    <text x="1030" y="439" text-anchor="middle" class="rudy-label">RUDY</text>
    <circle cx="190" cy="305" r="106" fill="#fffdf7" stroke="#d9b866" stroke-width="15"/>
    <circle cx="190" cy="305" r="106" fill="none" stroke="#17372e" stroke-width="11" stroke-dasharray="${scoreArc} 665.7" stroke-linecap="round" transform="rotate(-90 190 305)"/>
    <circle cx="190" cy="305" r="87" fill="none" stroke="#d9b866" stroke-opacity=".3" stroke-width="1.5"/>
    <text x="190" y="315" text-anchor="middle" class="score">${score}</text>
    <text x="190" y="348" text-anchor="middle" class="score-caption">CHEER POINTS</text>
    <text x="190" y="455" text-anchor="middle" class="confidence">${result.confidence.level.toUpperCase()} CONFIDENCE · ${result.confidence.percent}%</text>
    ${reasonLines}
    <text x="635" y="329" text-anchor="middle" class="section-label">SCORE BREAKDOWN</text>
    ${scoreTiles || '<text x="635" y="376" text-anchor="middle" class="reason">Not enough classified transaction data to calculate points.</text>'}
    <text x="635" y="418" text-anchor="middle" class="section-label">OBSERVED TRANSACTIONS</text>
    ${metricTiles}
    ${confidenceReason}
    <rect x="407" y="527" width="460" height="27" rx="13.5" fill="#b93231"/>
    <text x="637" y="545" text-anchor="middle" class="transfer-rule">TRANSFERS NEVER REDUCE YOUR SCORE</text>
    <text x="600" y="572" text-anchor="middle" class="foot">${escapeXml(result.wallet)}${url ? `  ·  ${url}` : ''}</text>
    <text x="600" y="589" text-anchor="middle" class="disclaimer">Entertainment only · Not financial or security advice · Recent Helius sample</text>
    <style>
      text {font-family:Arial,Helvetica,sans-serif;fill:#17372e}
      .brand {font:800 23px Arial,Helvetica,sans-serif;letter-spacing:4px}
      .archive {font-size:11px;font-weight:700;letter-spacing:2px;fill:#718078}
      .verdict {font-size:17px;font-weight:700;letter-spacing:2.2px;fill:#b93231}
      .title {font:700 42px Georgia,'Times New Roman',serif;fill:#17372e}
      .label {font-size:17px;font-weight:700;letter-spacing:1.2px;fill:#b93231}
      .rudy-label {font-size:11px;font-weight:800;letter-spacing:2px;fill:#718078}
      .score {font:800 78px Arial,Helvetica,sans-serif;fill:#17372e}
      .score-caption {font-size:12px;font-weight:800;letter-spacing:2px;fill:#b93231}
      .confidence {font-size:12px;font-weight:800;letter-spacing:1px;fill:#17372e}
      .reason {font-size:14px;fill:#4c5a54}
      .section-label {font-size:10px;font-weight:800;letter-spacing:1.7px;fill:#718078}
      .tile-label,.metric-label {font-size:10px;font-weight:800;letter-spacing:.6px;fill:#718078}
      .tile-value {font-size:19px;font-weight:800;fill:#17372e}
      .metric-value {font-size:21px;font-weight:800;fill:#17372e}
      .confidence-note {font-size:11px;fill:#718078}
      .transfer-rule {font-size:10px;font-weight:800;letter-spacing:1.6px;fill:#fffdf7}
      .foot {font-size:11px;font-weight:700;letter-spacing:.6px;fill:#17372e}
      .disclaimer {font-size:9px;letter-spacing:.5px;fill:#718078}
    </style>
  </svg>`
}

export function getVerdictFileName(wallet) {
  return `santas-list-${String(wallet).replace(/[^a-zA-Z0-9-]/g, '')}.png`
}

export async function renderVerdictPng(result, {
  documentRef = globalThis.document,
  urlApi = globalThis.URL,
  imageFactory = () => new Image(),
} = {}) {
  const svgBlob = new Blob([createVerdictSvg(result, globalThis.location?.origin ?? '')], {
    type: 'image/svg+xml;charset=utf-8',
  })
  const imageUrl = urlApi.createObjectURL(svgBlob)
  try {
    const image = imageFactory()
    image.src = imageUrl
    if (typeof image.decode === 'function') {
      await image.decode()
    } else {
      await new Promise((resolve, reject) => {
        image.onload = resolve
        image.onerror = () => reject(new Error('Could not render the verdict artwork.'))
      })
    }

    const canvas = documentRef.createElement('canvas')
    canvas.width = WIDTH
    canvas.height = HEIGHT
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas is unavailable in this browser.')
    context.drawImage(image, 0, 0, WIDTH, HEIGHT)
    const png = await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Could not create the verdict image.'))
      }, 'image/png')
    })
    return png
  } finally {
    urlApi.revokeObjectURL(imageUrl)
  }
}

export async function downloadVerdict(result, {
  documentRef = globalThis.document,
  urlApi = globalThis.URL,
  pngRenderer = renderVerdictPng,
  setTimeoutFn = globalThis.setTimeout,
} = {}) {
  const png = await pngRenderer(result)
  const downloadUrl = urlApi.createObjectURL(png)
  const anchor = documentRef.createElement('a')
  anchor.href = downloadUrl
  anchor.download = getVerdictFileName(result.wallet)
  anchor.style.display = 'none'
  documentRef.body?.appendChild(anchor)
  anchor.click()
  anchor.remove?.()
  const timer = setTimeoutFn(() => urlApi.revokeObjectURL(downloadUrl), 30_000)
  timer?.unref?.()
}

export async function shareVerdict(result, {
  navigatorRef = globalThis.navigator,
  clipboard = globalThis.navigator?.clipboard,
  pngRenderer = renderVerdictPng,
  websiteUrl = globalThis.location?.origin ?? '',
} = {}) {
  const siteUrl = normalizeWebsiteUrl(websiteUrl)
  const text = `${result.personality.verdict}: ${result.personality.name} — Cheer Score ${result.score ?? 'unknown'}. ${result.wallet}.${siteUrl ? ` ${siteUrl}` : ''} · Entertainment only, not financial or security advice.`

  if (navigatorRef?.share) {
    try {
      const png = await pngRenderer(result)
      const file = new File([png], getVerdictFileName(result.wallet), { type: 'image/png' })
      if (navigatorRef.canShare?.({ files: [file] })) {
        await navigatorRef.share({ files: [file], title: 'Santa’s List verdict', text })
        return 'Verdict card shared.'
      }
    } catch (error) {
      if (error?.name === 'AbortError') throw error
    }

    await navigatorRef.share({ title: 'Santa’s List verdict', text })
    return 'Verdict shared.'
  }

  if (!clipboard?.writeText) {
    throw new Error('Sharing and clipboard are unavailable in this browser.')
  }
  await clipboard.writeText(text)
  return 'Verdict summary copied. Download the PNG card to share the artwork.'
}
