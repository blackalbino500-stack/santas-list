const WIDTH = 1200
const HEIGHT = 630
const WEBSITE_URL = 'https://santas-list-delta.vercel.app'

function displayValue(value) {
  return value === null || value === undefined ? '-' : String(value)
}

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

function wrapText(value, maxLength, maxLines = Number.POSITIVE_INFINITY) {
  const words = String(value ?? '').trim().split(/\s+/)
  const lines = []
  let line = ''

  for (const word of words) {
    if (!word) continue
    if (word.length > maxLength) {
      if (line) {
        lines.push(line)
        line = ''
      }
      for (let index = 0; index < word.length; index += maxLength) {
        lines.push(word.slice(index, index + maxLength))
      }
      continue
    }

    if (line && `${line} ${word}`.length > maxLength) {
      lines.push(line)
      line = word
    } else {
      line = line ? `${line} ${word}` : word
    }
  }
  if (line) lines.push(line)
  if (lines.length <= maxLines) return lines
  const visible = lines.slice(0, maxLines)
  visible[maxLines - 1] = `${visible[maxLines - 1].replace(/[.,;:!?-]*$/, '')}...`
  return visible
}

function textLines(lines, { x, y, lineHeight, className, anchor = 'start' }) {
  return lines.map((line, index) =>
    `<text x="${x}" y="${y + index * lineHeight}" text-anchor="${anchor}" class="${className}">${escapeXml(line)}</text>`,
  ).join('')
}

function createRudySvg() {
  return `<g transform="translate(1018 309) scale(1.38)">
    <path d="M-25 -60 Q-58 -100 -72 -72 M-48 -83 L-68 -98 M-53 -78 L-79 -80 M25 -60 Q58 -100 72 -72 M48 -83 L68 -98 M53 -78 L79 -80" fill="none" stroke="#123B2C" stroke-width="9" stroke-linecap="round"/>
    <path d="M-67 -24 Q-98 -50 -104 -29 Q-98 -4 -69 1 M67 -24 Q98 -50 104 -29 Q98 -4 69 1" fill="#B98456" stroke="#123B2C" stroke-width="4"/>
    <ellipse cx="0" cy="0" rx="72" ry="78" fill="#B98456" stroke="#123B2C" stroke-width="5"/>
    <ellipse cx="-25" cy="-7" rx="7" ry="10" fill="#202522"/><ellipse cx="25" cy="-7" rx="7" ry="10" fill="#202522"/>
    <ellipse cx="0" cy="32" rx="43" ry="29" fill="#F8EBD5" stroke="#123B2C" stroke-width="4"/>
    <circle cx="0" cy="14" r="13" fill="#A52A32" stroke="#123B2C" stroke-width="3"/>
    <path d="M-65 56 Q0 83 65 56 L56 78 Q0 101 -56 78Z" fill="#A52A32" stroke="#123B2C" stroke-width="4"/>
    <path d="M28 66 L50 65 L46 88 L25 82Z" fill="#D6A84D" stroke="#123B2C" stroke-width="3"/>
  </g>`
}

function metricValue(metrics, key) {
  return displayValue(metrics?.[key])
}

export function createVerdictSvg(result, websiteUrl = WEBSITE_URL) {
  const titleLines = wrapText(result.personality.name, 30, 2)
  const titleFontSize = titleLines.length > 1 ? 36 : 43
  const titleY = 157
  const subtitleY = titleY + titleLines.length * (titleFontSize + 5) + 2
  const subtitleLines = wrapText(result.personality.label, 62, 1)
  const reasonY = subtitleY + 32
  const titleSvg = textLines(titleLines, {
    x: 78,
    y: titleY,
    lineHeight: titleFontSize + 5,
    className: 'personality-title',
  })
  const subtitleSvg = textLines(subtitleLines, {
    x: 79,
    y: subtitleY,
    lineHeight: 20,
    className: 'subtitle',
  })
  const reasonSvg = textLines(wrapText(result.personality.reason, 83, 2), {
    x: 78,
    y: reasonY,
    lineHeight: 18,
    className: 'reason',
  })
  const url = escapeXml(normalizeWebsiteUrl(websiteUrl || WEBSITE_URL))
  const metrics = result.metrics ?? {}
  const coverage = result.dataCoverage ?? {}
  const score = displayValue(result.score)
  const scoreArc = typeof result.score === 'number'
    ? (Math.min(100, Math.max(0, result.score)) / 100) * 552.9
    : 0
  const confidencePercent = result.confidence?.percent === null || result.confidence?.percent === undefined
    ? '-'
    : `${displayValue(result.confidence.percent)}%`
  const confidenceLevel = String(result.confidence?.level ?? 'unknown').toUpperCase()
  const scoreParts = result.scoreBreakdown
    ? [
      ['BASE', result.scoreBreakdown.neutralStartingPoints],
      ['SWAPS', result.scoreBreakdown.swapActivity],
      ['NFT', result.scoreBreakdown.nftActivity],
      ['STAKE', result.scoreBreakdown.stakingActivity],
      ['VARIETY', result.scoreBreakdown.categoryVariety],
    ]
    : []
  const scoreTiles = scoreParts.map(([label, points], index) => {
    const x = 76 + index * 105
    return `<g>
      <rect x="${x}" y="514" width="96" height="43" rx="6" fill="#F8EBD5" stroke="#D6A84D" stroke-width="1.5"/>
      <text x="${x + 48}" y="530" text-anchor="middle" class="tile-label">${label}</text>
      <text x="${x + 48}" y="548" text-anchor="middle" class="tile-value">${points === null || points === undefined ? '-' : `+${points}`}</text>
    </g>`
  }).join('')
  const metricItems = [
    ['SAMPLE', `${displayValue(metrics.analyzedTransactions)} / ${displayValue(coverage.sampleLimit ?? result.sampleLimit)}`],
    ['SWAPS', metricValue(metrics, 'swapTransactions')],
    ['NFT', metricValue(metrics, 'nftTransactions')],
    ['STAKE', metricValue(metrics, 'stakingTransactions')],
    ['TRANSFER', metricValue(metrics, 'transferTransactions')],
  ]
  const activityItems = metricItems.map(([label, value], index) => {
    const x = 325 + index * 96
    return `<g>
      <text x="${x}" y="367" class="activity-label">${label}</text>
      <text x="${x}" y="391" class="activity-value">${escapeXml(value)}</text>
    </g>`
  }).join('')
  const sampleCoverageLabel = coverage.sampleCapacityPercent === null || coverage.sampleCapacityPercent === undefined
    ? 'Sample coverage unavailable'
    : `${displayValue(coverage.sampleCapacityPercent)}% of sample limit`
  const confidenceValue = typeof result.confidence?.percent === 'number'
    ? Math.min(100, Math.max(0, result.confidence.percent)) * 4.86
    : 0

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
    <rect width="${WIDTH}" height="${HEIGHT}" fill="#F8EBD5"/>
    <rect x="20" y="18" width="1160" height="594" rx="17" fill="#FBF3E4" stroke="#123B2C" stroke-width="2"/>
    <rect x="34" y="32" width="1132" height="566" rx="11" fill="none" stroke="#D6A84D" stroke-width="1.5"/>
    <path d="M58 111H1142" stroke="#123B2C" stroke-opacity=".18"/>
    <path d="M846 130V474" stroke="#123B2C" stroke-opacity=".16"/>
    <g transform="translate(76 69)" fill="none" stroke="#D6A84D" stroke-width="2" stroke-linecap="round">
      <path d="M0 -12V12M-10 -6L10 6M10 -6L-10 6M0 -8L-3 -5M0 -8L3 -5M0 8L-3 5M0 8L3 5"/>
    </g>
    <text x="98" y="68" class="brand">SANTA'S LIST</text>
    <text x="99" y="91" class="tagline">SANTA KNOWS WHAT YOU DID ON SOLANA.</text>
    ${titleSvg}
    ${subtitleSvg}
    ${reasonSvg}
    ${createRudySvg()}
    <text x="1018" y="464" text-anchor="middle" class="rudy-label">RUDY</text>
    <circle cx="174" cy="389" r="91" fill="#FFF9EC" stroke="#D6A84D" stroke-width="12"/>
    <circle cx="174" cy="389" r="91" fill="none" stroke="#123B2C" stroke-width="9" stroke-dasharray="${scoreArc} 571.8" stroke-linecap="round" transform="rotate(-90 174 389)"/>
    <circle cx="174" cy="389" r="75" fill="none" stroke="#D6A84D" stroke-opacity=".28" stroke-width="1.5"/>
    <text x="174" y="394" text-anchor="middle" class="score">${escapeXml(score)}</text>
    <text x="174" y="421" text-anchor="middle" class="score-caption">CHEER POINTS</text>
    <text x="325" y="331" class="confidence">${escapeXml(confidenceLevel)} CONFIDENCE</text>
    <text x="811" y="331" text-anchor="end" class="confidence-percent">${escapeXml(confidencePercent)}</text>
    <rect x="325" y="340" width="486" height="5" rx="2.5" fill="#E9DFC9"/>
    <rect x="325" y="340" width="${confidenceValue}" height="5" rx="2.5" fill="#D6A84D"/>
    <text x="325" y="358" class="section-label">WALLET ACTIVITY IN THIS SAMPLE</text>
    ${activityItems}
    <text x="325" y="427" class="wallet-label">WALLET</text>
    <text x="384" y="427" class="wallet-value">${escapeXml(result.wallet)}</text>
    <text x="325" y="450" class="transfer-note">Transfers are shown for context. They never reduce the score.</text>
    <text x="76" y="495" class="section-label">CHEER SCORE BREAKDOWN</text>
    ${scoreTiles || '<text x="76" y="536" class="missing-note">Score breakdown unavailable for this result.</text>'}
    <text x="638" y="519" class="coverage-label">RECENT SAMPLE</text>
    <text x="638" y="541" class="coverage-value">${escapeXml(displayValue(metrics.analyzedTransactions))} / ${escapeXml(displayValue(coverage.sampleLimit ?? result.sampleLimit))} TRANSACTIONS</text>
    <text x="638" y="560" class="coverage-note">${escapeXml(sampleCoverageLabel)} - recent sample only</text>
    <path d="M58 574H1142" stroke="#123B2C" stroke-opacity=".16"/>
    <text x="600" y="592" text-anchor="middle" class="website">${url}</text>
    <style>
      text {font-family:Arial,Helvetica,sans-serif;fill:#202522}
      .brand {font-size:21px;font-weight:800;letter-spacing:3.2px;fill:#123B2C}
      .tagline {font-size:9px;font-weight:700;letter-spacing:1.35px;fill:#A52A32}
      .personality-title {font-family:Georgia,'Times New Roman',serif;font-size:${titleFontSize}px;font-weight:700;fill:#123B2C}
      .subtitle {font-size:17px;font-weight:700;letter-spacing:.4px;fill:#A52A32}
      .reason {font-size:13px;fill:#4B514D}
      .rudy-label {font-size:12px;font-weight:800;letter-spacing:3px;fill:#123B2C}
      .score {font-size:72px;font-weight:800;fill:#123B2C}
      .score-caption {font-size:11px;font-weight:800;letter-spacing:1.7px;fill:#A52A32}
      .confidence,.confidence-percent {font-size:12px;font-weight:800;letter-spacing:1px;fill:#123B2C}
      .confidence-percent {fill:#A52A32}
      .section-label,.coverage-label {font-size:9px;font-weight:800;letter-spacing:1.45px;fill:#69736C}
      .activity-label {font-size:8px;font-weight:800;letter-spacing:.9px;fill:#69736C}
      .activity-value {font-size:17px;font-weight:800;fill:#123B2C}
      .wallet-label {font-size:8px;font-weight:800;letter-spacing:1px;fill:#69736C}
      .wallet-value {font-size:11px;font-weight:700;fill:#123B2C}
      .transfer-note {font-size:10px;font-weight:700;fill:#A52A32}
      .tile-label {font-size:8px;font-weight:800;letter-spacing:.8px;fill:#69736C}
      .tile-value {font-size:16px;font-weight:800;fill:#123B2C}
      .coverage-value {font-size:14px;font-weight:800;letter-spacing:.5px;fill:#123B2C}
      .coverage-note,.missing-note {font-size:9px;fill:#69736C}
      .website {font-size:12px;font-weight:800;letter-spacing:1px;fill:#123B2C}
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
  await documentRef.fonts?.ready
  const svgBlob = new Blob([createVerdictSvg(result, WEBSITE_URL)], {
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
  websiteUrl = WEBSITE_URL,
} = {}) {
  const siteUrl = normalizeWebsiteUrl(websiteUrl || WEBSITE_URL)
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
