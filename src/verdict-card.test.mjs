import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createVerdictSvg,
  downloadVerdict,
  getVerdictFileName,
  renderVerdictPng,
  shareVerdict,
} from './verdict-card.mjs'

const result = {
  wallet: 'So111...11112',
  sampleLimit: 100,
  score: 74,
  scoreBreakdown: {
    neutralStartingPoints: 50,
    swapActivity: 4,
    nftActivity: 10,
    stakingActivity: 0,
    categoryVariety: 10,
  },
  scoreExplanation: 'Explainable evidence score',
  personality: {
    id: 'digital-collector',
    name: 'The Digital Collector',
    label: 'NFT activity spotted',
    verdict: 'A keeper of on-chain keepsakes',
    reason: 'Two NFT-tagged transactions appeared.',
    traits: ['2 NFT-tagged transactions observed'],
  },
  confidence: { level: 'moderate', percent: 63, reason: 'Limited recent sample.' },
  dataCoverage: { sampleLimit: 100, sampleCapacityPercent: 5 },
  metrics: {
    analyzedTransactions: 5,
    swapTransactions: 1,
    nftTransactions: 2,
    stakingTransactions: 0,
    transferTransactions: 2,
  },
}

test('generates branded card content with score, rationale, activity, Rudy, and website URL', () => {
  const svg = createVerdictSvg(result, 'https://santas-list.example@')

  assert.match(svg, /SANTA'S LIST/)
  assert.match(svg, /The Digital Collector/)
  assert.match(svg, /74/)
  assert.match(svg, /Two NFT-tagged transactions appeared/)
  assert.match(svg, /class="activity-label">NFTS</)
  assert.match(svg, /class="activity-value">2</)
  assert.match(svg, /RECENT SAMPLE  5 \/ 100/)
  assert.match(svg, /santas-list\.example/)
  assert.doesNotMatch(svg, /santas-list\.example@/)
  assert.match(svg, /class="score-breakdown">BASE \+50/)
  assert.match(svg, /class="footer-wallet">WALLET  So111\.\.\.11112</)
  assert.match(svg, /class="footer-disclaimer">ENTERTAINMENT ONLY - NOT FINANCIAL OR SECURITY ADVICE</)
  assert.match(svg, /width="1200" height="630"/)
  assert.match(svg, /image|<svg/)
})

test('uses the production website by default and preserves actual dynamic values', () => {
  const svg = createVerdictSvg(result)
  assert.match(svg, /santas-list-delta\.vercel\.app/)
  assert.match(svg, /class="score">?/)
  assert.match(svg, />74</)
  assert.match(svg, /class="activity-value">1</)
  assert.match(svg, /class="activity-value">2</)
  assert.match(svg, /class="confidence-percent">63%/)
  assert.match(svg, /RECENT SAMPLE  5 \/ 100  \|  5%/)

  const fullWallet = 'So11111111111111111111111111111111111111112'
  const fullWalletSvg = createVerdictSvg({ ...result, wallet: fullWallet })
  assert.match(fullWalletSvg, /class="footer-wallet">WALLET  So11\.\.\.1112</)
  assert.doesNotMatch(fullWalletSvg, new RegExp(fullWallet))
})

test('renders four distinct dynamic activity blocks and Rudy in a Santa hat', () => {
  const svg = createVerdictSvg(result)

  assert.equal((svg.match(/class="activity-label"/g) ?? []).length, 4)
  assert.match(svg, /class="activity-label">SWAPS</)
  assert.match(svg, /class="activity-label">NFTS</)
  assert.match(svg, /class="activity-label">STAKING</)
  assert.match(svg, /class="activity-label">TRANSFERS</)
  assert.match(svg, /class="activity-value">1</)
  assert.match(svg, /class="activity-value">2</)
  assert.match(svg, /class="activity-value">0</)
  assert.match(svg, /fill="#A52A32" stroke="#123B2C" stroke-width="4" stroke-linejoin="round"/)
  assert.match(svg, /circle cx="21" cy="-108" r="9"/)
  assert.match(svg, /M-13 40 Q0 53 13 40/)
  assert.equal((svg.match(/fill="#D6A84D" stroke="#123B2C" stroke-width="3"/g) ?? []).length, 2)
})

test('keeps the Cheer Score label and explanation in separate layout regions', () => {
  const longExplanation = 'Two NFT-tagged transactions appeared, along with a broad sample of other observed transactions. '.repeat(3)
  const svg = createVerdictSvg({
    ...result,
    personality: { ...result.personality, reason: longExplanation },
  })

  assert.match(svg, /<text x="155" y="326"[^>]+class="score">/)
  assert.match(svg, /<text x="155" y="362"[^>]+class="score-caption">CHEER SCORE/)
  assert.match(svg, /<rect x="76" y="531" width="1048" height="43"/)
  assert.match(svg, /<text x="205" y="548"[^>]+class="reason">/)
  assert.match(svg, /<text x="205" y="562"[^>]+class="reason">/)
  assert.match(svg, /<path d="M58 578H1142"/)
  assert.match(svg, /<text x="600" y="591"[^>]+class="website">/)
  assert.match(svg, /<text x="76" y="591"[^>]+class="footer-wallet">/)
})

test('wraps long personality titles and subtitles without clipping their source text', () => {
  const longName = 'The Extraordinarily Festive Blockchain Holiday Archivist'
  const longSubtitle = 'A patient collector of on-chain winter treasures'
  const svg = createVerdictSvg({
    ...result,
    personality: { ...result.personality, name: longName, label: longSubtitle },
  })

  assert.match(svg, /The Extraordinarily Festive/)
  assert.match(svg, /Blockchain Holiday Archivist/)
  assert.match(svg, /A patient collector of on-chain winter treasures/)
  assert.match(svg, /font-size:36px/)
  assert.match(svg, /<text x="78" y="145"[^>]+class="personality-title">The Extraordinarily Festive/)
  assert.match(svg, /<text x="78" y="186"[^>]+class="personality-title">Blockchain Holiday Archivist/)
  assert.match(svg, /<text x="79" y="229"[^>]+class="subtitle">/)
})

test('represents unavailable metrics, score parts, coverage, and confidence as unknown', () => {
  const sparse = {
    ...result,
    score: null,
    scoreBreakdown: null,
    confidence: { level: 'limited', percent: null, reason: 'No recognized transactions.' },
    dataCoverage: { sampleLimit: null, sampleCapacityPercent: null },
    sampleLimit: null,
    metrics: {
      analyzedTransactions: 0,
      swapTransactions: null,
      nftTransactions: undefined,
      stakingTransactions: 0,
      transferTransactions: null,
    },
  }
  const svg = createVerdictSvg(sparse)

  assert.match(svg, /class="score">-</)
  assert.match(svg, /RECENT SAMPLE  0 \/ -/)
  assert.match(svg, /class="score-breakdown">Score breakdown unavailable/)
  assert.match(svg, /class="activity-value">-</)
  assert.match(svg, /class="activity-value">0</)
  assert.match(svg, /class="confidence-percent">-</)
  assert.match(svg, /class="footer-wallet">WALLET  So111\.\.\.11112</)
})

test('uses transaction coverage values from available response fields', () => {
  const coverageOnly = {
    ...result,
    dataCoverage: { ...result.dataCoverage, analyzedTransactions: 7, sampleLimit: 40, sampleCapacityPercent: 17 },
    metrics: { ...result.metrics, analyzedTransactions: undefined, sampleLimit: undefined, sampleCapacityPercent: undefined },
  }
  const svg = createVerdictSvg(coverageOnly)

  assert.match(svg, /RECENT SAMPLE  7 \/ 40  \|  17%/)
})

test('escapes external and transaction-derived text before embedding it in the card', () => {
  const dangerousResult = {
    ...result,
    personality: { ...result.personality, name: '<script>alert("x")</script>' },
  }
  const svg = createVerdictSvg(dangerousResult, 'https://example.test/?x=<x>')

  assert.doesNotMatch(svg, /<script>/)
  assert.match(svg, /&lt;script&gt;/)
  assert.match(svg, /&lt;x&gt;/)
})

test('renders SVG artwork as a portable PNG blob and revokes temporary SVG URLs', async () => {
  let drawnImage
  let fontReady = false
  const revoked = []
  const fakeCanvas = {
    width: 0,
    height: 0,
    getContext: () => ({ drawImage: (...args) => { drawnImage = args } }),
    toBlob: (callback, type) => callback(new Blob(['png-bytes'], { type })),
  }
  const png = await renderVerdictPng(result, {
    documentRef: {
      fonts: { ready: Promise.resolve().then(() => { fontReady = true }) },
      createElement: () => fakeCanvas,
    },
    urlApi: {
      createObjectURL: (blob) => {
        assert.equal(fontReady, true)
        assert.match(blob.type, /image\/svg\+xml/)
        return 'blob:svg'
      },
      revokeObjectURL: (url) => revoked.push(url),
    },
    imageFactory: () => ({ src: '', decode: async () => {} }),
  })

  assert.equal(png.type, 'image/png')
  assert.equal(fakeCanvas.width, 1200)
  assert.equal(fakeCanvas.height, 630)
  assert.equal(drawnImage[0].src, 'blob:svg')
  assert.deepEqual(revoked, ['blob:svg'])
})

test('downloads a PNG card with a safe filename', async () => {
  let clicked = false
  let revoked
  let delayedRevoke
  const anchor = { style: {}, click: () => { clicked = true }, remove: () => {} }

  await downloadVerdict(result, {
    pngRenderer: async () => new Blob(['png'], { type: 'image/png' }),
    documentRef: { createElement: () => anchor },
    urlApi: {
      createObjectURL: (blob) => {
        assert.equal(blob.type, 'image/png')
        return 'blob:png'
      },
      revokeObjectURL: (url) => { revoked = url },
    },
    setTimeoutFn: (callback) => { delayedRevoke = callback },
  })

  assert.equal(anchor.download, 'santas-list-So11111112.png')
  assert.equal(anchor.href, 'blob:png')
  assert.equal(clicked, true)
  delayedRevoke()
  assert.equal(revoked, 'blob:png')
  assert.equal(getVerdictFileName('wallet!?'), 'santas-list-wallet.png')
})

test('shares PNG files when supported and falls back to share text or clipboard', async (context) => {
  await context.test('native image sharing', async () => {
    let shared
    const message = await shareVerdict(result, {
      websiteUrl: 'https://santas-list.example',
      navigatorRef: {
        canShare: ({ files }) => files[0].type === 'image/png',
        share: async (data) => { shared = data },
      },
      pngRenderer: async () => new Blob(['png'], { type: 'image/png' }),
    })
    assert.equal(message, 'Verdict card shared.')
    assert.equal(shared.files[0].type, 'image/png')
    assert.match(shared.text, /https:\/\/santas-list\.example/)
  })

  await context.test('text share fallback', async () => {
    let shared
    const message = await shareVerdict(result, {
      navigatorRef: {
        canShare: () => false,
        share: async (data) => { shared = data },
      },
      pngRenderer: async () => { throw new Error('No canvas') },
    })
    assert.equal(message, 'Verdict shared.')
    assert.equal(shared.files, undefined)
  })

  await context.test('clipboard fallback', async () => {
    let copied = ''
    const message = await shareVerdict(result, {
      navigatorRef: {},
      clipboard: { writeText: async (text) => { copied = text } },
      websiteUrl: 'https://santas-list.example',
    })
    assert.match(message, /copied/)
    assert.match(copied, /The Digital Collector/)
    assert.match(copied, /https:\/\/santas-list\.example/)
  })
})
