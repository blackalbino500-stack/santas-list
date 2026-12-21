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

function createRudySvg() {
  return `<g transform="translate(1010 235)">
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
  const activityLines = [
    `${result.metrics.analyzedTransactions} transactions in the recent sample`,
    `${result.metrics.swapTransactions} swap-tagged transactions`,
    `${result.metrics.nftTransactions} NFT-tagged transactions`,
    `${result.metrics.stakingTransactions} stake-tagged transactions`,
    `${result.metrics.transferTransactions} transfers observed · no penalty`,
  ]
  const lines = activityLines
  const lineGap = Math.min(28, 170 / Math.max(lines.length, 1))
  const details = lines.map((line, index) =>
    `<text x="600" y="${382 + index * lineGap}" text-anchor="middle" class="detail">${escapeXml(line)}</text>`,
  ).join('')
  const url = escapeXml(websiteUrl)
  const confidence = `${result.confidence.level.toUpperCase()} CONFIDENCE · ${result.confidence.percent}%`
  const breakdown = result.scoreBreakdown
    ? `Base +${result.scoreBreakdown.neutralStartingPoints} · swaps +${result.scoreBreakdown.swapActivity} · NFT +${result.scoreBreakdown.nftActivity} · stake +${result.scoreBreakdown.stakingActivity} · variety +${result.scoreBreakdown.categoryVariety}`
    : 'Insufficient classified data for a score'

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
    <rect width="${WIDTH}" height="${HEIGHT}" fill="#f4f0e6"/>
    <rect x="28" y="24" width="1144" height="582" rx="8" fill="#fbf8ef" stroke="#17372e" stroke-width="2"/>
    <rect x="43" y="39" width="1114" height="552" rx="4" fill="none" stroke="#17372e" stroke-opacity=".22"/>
    <text x="600" y="77" text-anchor="middle" class="brand">✳ SANTA’S LIST · NORTH POLE ARCHIVES</text>
    <line x1="120" y1="96" x2="1080" y2="96" stroke="#17372e" stroke-opacity=".25"/>
    <text x="600" y="133" text-anchor="middle" class="verdict">${escapeXml(result.personality.verdict)}</text>
    <text x="600" y="180" text-anchor="middle" class="title">${escapeXml(result.personality.name)}</text>
    <text x="600" y="207" text-anchor="middle" class="label">${escapeXml(result.personality.label)}</text>
    ${createRudySvg()}
    <circle cx="200" cy="248" r="74" fill="#fbf8ef" stroke="#d9b866" stroke-width="12"/>
    <circle cx="200" cy="248" r="74" fill="none" stroke="#17372e" stroke-width="7" stroke-dasharray="${result.score === null ? 0 : (result.score / 100) * 465} 465" stroke-linecap="round" transform="rotate(-90 200 248)"/>
    <text x="200" y="246" text-anchor="middle" class="score">${result.score === null ? '—' : result.score}</text>
    <text x="200" y="270" text-anchor="middle" class="score-caption">CHEER SCORE</text>
    <text x="600" y="242" text-anchor="middle" class="confidence">${confidence}</text>
    <text x="600" y="265" text-anchor="middle" class="explanation">${escapeXml(result.personality.reason)}</text>
    <text x="600" y="285" text-anchor="middle" class="explanation">${escapeXml(breakdown)}</text>
    ${details}
    <text x="600" y="568" text-anchor="middle" class="foot">${escapeXml(result.wallet)} · ${url}</text>
    <text x="600" y="587" text-anchor="middle" class="foot">Recent Helius sample · Entertainment only, not financial or security advice</text>
    <style>
      .brand,.label,.confidence,.explanation,.detail,.foot,.verdict,.score-caption {font-family:Arial,sans-serif;fill:#17372e}
      .brand,.label,.confidence,.score-caption,.foot {font-weight:700;letter-spacing:1.5px}
      .brand,.label {font-size:15px}
      .verdict {font:700 17px Arial,sans-serif;letter-spacing:2px;fill:#b93231}
      .title {font:700 38px Georgia,serif;fill:#17372e}
      .confidence {font-size:14px;fill:#b93231}
      .explanation {font-size:12px}
      .detail {font:15px Arial,sans-serif}
      .score {font:700 42px Arial,sans-serif;fill:#17372e}
      .score-caption {font-size:9px}
      .foot {font-size:10px;fill:#718078}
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
  const text = `${result.personality.verdict}: ${result.personality.name} — Cheer Score ${result.score ?? 'unknown'}. ${result.wallet}. ${websiteUrl} · Entertainment only, not financial or security advice.`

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
