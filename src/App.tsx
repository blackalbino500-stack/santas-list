import { useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'

type WalletAnalysis = {
  wallet: string
  sampleLimit: number
  score: number | null
  personality: {
    name: string
    label: string
    verdict: string
    traits: string[]
  }
  metrics: {
    analyzedTransactions: number
    classifiedTransactions: number
    unclassifiedTransactions: number
    swapTransactions: number
    nftTransactions: number
    stakingTransactions: number
    transferTransactions: number
    observedCategories: string[]
    oldestObservedAt: number | null
    newestObservedAt: number | null
  }
}

type ApiError = {
  error?: {
    code?: string
    message?: string
  }
}

function Snowflake({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20 3v34M7.2 11.5l25.6 17M32.8 11.5l-25.6 17M20 8l-5 5M20 8l5 5M20 32l-5-5M20 32l5-5M10 14l-7 1M10 14l2-6M30 26l7-1M30 26l-2 6M30 14l7 1M30 14l-2-6M10 26l-7-1M10 26l2 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ChevronIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="m7 4 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function formatDate(timestamp: number | null) {
  if (timestamp === null) return 'Unknown'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(timestamp * 1000)
}

function escapeXml(value: string) {
  return value.replace(/[<>&'"]/g, (character) => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    "'": '&apos;',
    '"': '&quot;',
  })[character] ?? character)
}

function createVerdictSvg(result: WalletAnalysis) {
  const score = result.score === null ? 'UNSCORED' : `${result.score} CHEER POINTS`
  const metrics = [
    `${result.metrics.analyzedTransactions} transactions analyzed`,
    `${result.metrics.swapTransactions} swap-tagged`,
    `${result.metrics.nftTransactions} NFT-tagged`,
    `${result.metrics.stakingTransactions} stake-tagged`,
  ]
  const traits = result.personality.traits
  const lines = [...traits, ...metrics]
  const detailLines = lines.map((line, index) =>
    `<text x="600" y="${380 + index * 25}" text-anchor="middle" class="detail">${escapeXml(line)}</text>`,
  ).join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="#f4f0e6"/>
    <rect x="30" y="30" width="1140" height="570" rx="8" fill="#fbf8ef" stroke="#17372e" stroke-width="2"/>
    <rect x="45" y="45" width="1110" height="540" rx="4" fill="none" stroke="#17372e" stroke-opacity=".22"/>
    <text x="600" y="100" text-anchor="middle" class="brand">✳ SANTA’S LIST · NORTH POLE ARCHIVES</text>
    <line x1="180" y1="126" x2="1020" y2="126" stroke="#17372e" stroke-opacity=".25"/>
    <text x="600" y="178" text-anchor="middle" class="verdict">${escapeXml(result.personality.verdict.toUpperCase())}</text>
    <text x="600" y="238" text-anchor="middle" class="title">${escapeXml(result.personality.name)}</text>
    <text x="600" y="278" text-anchor="middle" class="label">${escapeXml(result.personality.label)}</text>
    <text x="600" y="324" text-anchor="middle" class="score">${score}</text>
    <text x="600" y="350" text-anchor="middle" class="foot">${result.score === null ? 'Insufficient supported signals for a score' : 'Neutral 50 + 10 per observed category · transfers never subtract'}</text>
    ${detailLines}
    <text x="600" y="568" text-anchor="middle" class="foot">Recent Helius transaction sample · Entertainment only, not financial or security advice</text>
    <text x="600" y="588" text-anchor="middle" class="foot">${escapeXml(result.wallet)}</text>
    <style>
      .brand,.label,.score,.detail,.foot,.verdict {font-family:Arial,sans-serif;fill:#17372e}
      .brand,.label,.score,.foot {font-weight:700;letter-spacing:2px}
      .brand,.label,.foot {font-size:15px}
      .verdict {font:700 19px Arial,sans-serif;letter-spacing:4px;fill:#b93231}
      .title {font:700 45px Georgia,serif;fill:#17372e}
      .score {font-size:18px;fill:#b93231}
      .detail {font-size:18px}
      .foot {font-size:12px;fill:#718078}
    </style>
  </svg>`
}

function getFileName(wallet: string) {
  return `santas-list-${wallet.replace(/[^a-zA-Z0-9-]/g, '')}.svg`
}

function downloadVerdict(result: WalletAnalysis) {
  const blob = new Blob([createVerdictSvg(result)], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = getFileName(result.wallet)
  anchor.click()
  URL.revokeObjectURL(url)
}

async function shareVerdict(result: WalletAnalysis) {
  const file = new File([createVerdictSvg(result)], getFileName(result.wallet), { type: 'image/svg+xml' })
  const text = `${result.personality.verdict}: ${result.personality.name} — ${result.wallet}. Entertainment only, not financial or security advice.`
  if (navigator.share && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: 'Santa’s List verdict', text })
    return 'Verdict card shared.'
  }
  if (navigator.share) {
    await navigator.share({ title: 'Santa’s List verdict', text })
    return 'Verdict shared.'
  }
  await navigator.clipboard.writeText(text)
  return 'Verdict summary copied. Download the card to share the artwork.'
}

export default function App() {
  const [address, setAddress] = useState('')
  const [result, setResult] = useState<WalletAnalysis | null>(null)
  const [isChecking, setIsChecking] = useState(false)
  const [error, setError] = useState('')
  const [shareMessage, setShareMessage] = useState('')

  async function checkAddress(event: FormEvent) {
    event.preventDefault()
    const walletAddress = address.trim()
    if (!walletAddress || isChecking) return

    setIsChecking(true)
    setResult(null)
    setError('')
    setShareMessage('')
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ address: walletAddress }),
      })
      const payload = await response.json() as WalletAnalysis | ApiError
      if (!response.ok) {
        throw new Error(('error' in payload && payload.error?.message) || 'Wallet analysis failed. Please try again.')
      }
      setResult(payload as WalletAnalysis)
      setAddress('')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Wallet analysis failed. Please try again.')
    } finally {
      setIsChecking(false)
    }
  }

  async function shareResult() {
    if (!result) return
    setShareMessage('')
    try {
      setShareMessage(await shareVerdict(result))
    } catch (caught) {
      if (caught instanceof Error && caught.name === 'AbortError') return
      setShareMessage(caught instanceof Error ? 'Sharing is unavailable in this browser. Download the card instead.' : 'Sharing is unavailable. Download the card instead.')
    }
  }

  return (
    <main className="page">
      <header className="header">
        <a className="brand" href="#" aria-label="Santa's List home">
          <span className="brand-mark"><Snowflake /></span>
          <span>SANTA’S LIST</span>
        </a>
        <span className="header-note">A SOLANA WALLET CHECKER</span>
      </header>

      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow"><span /> THE NORTH POLE INTELLIGENCE UNIT</p>
          <h1>Was your wallet<br /><em>naughty or nice?</em></h1>
          <p className="intro">Santa is watching—and he’s bringing the whole on-chain ledger. Enter a Solana wallet to reveal its holiday fate.</p>

          <form className="wallet-form" onSubmit={checkAddress}>
            <label htmlFor="wallet-address">SOLANA WALLET ADDRESS</label>
            <div className="input-row">
              <input
                id="wallet-address"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Paste wallet address..."
                autoComplete="off"
                spellCheck={false}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'wallet-error' : undefined}
              />
              <button className="check-button" type="submit" disabled={!address.trim() || isChecking}>
                {isChecking ? 'Checking...' : 'Check the list'}
                {!isChecking && <ChevronIcon />}
              </button>
            </div>
            {error && <p className="error-message" id="wallet-error" role="alert">{error}</p>}
          </form>
          <p className="disclaimer">For entertainment only. Not a financial or security assessment. We never ask for keys or seed phrases.</p>
        </div>

        <div className="hero-art" aria-label="North Pole archive card">
          <Snowflake className="corner-snowflake top-left" />
          <Snowflake className="corner-snowflake bottom-right" />

          {isChecking ? (
            <div className="loading-card" role="status" aria-live="polite">
              <span className="loader" />
              <strong>CONSULTING THE LEDGER</strong>
              <span>Fetching the latest transaction sample...</span>
            </div>
          ) : result ? (
            <div className="result-card" aria-live="polite">
              <div className="result-head">
                <span>OFFICIAL VERDICT</span>
                <span>HELIUS · RECENT SAMPLE</span>
              </div>
              <div className={`stamp small ${result.score === null ? 'unknown' : ''}`}>
                <span>SANTA’S LIST</span>
                <strong>{result.score === null ? 'UNKNOWN' : result.score >= 70 ? 'NICE' : 'IN REVIEW'}</strong>
                <span>{result.score === null ? 'NOT SCORED' : `${result.score} CHEER POINTS`}</span>
              </div>
              <p className="score-explanation">
                {result.score === null
                  ? 'Not enough supported activity signals to score.'
                  : 'Neutral 50 + 10 per observed category · transfers never subtract'}
              </p>
              <p className="wallet-id">{result.wallet}</p>
              <h2>{result.personality.name}</h2>
              <p className="personality-label">{result.personality.label}</p>
              <div className="traits">
                {result.personality.traits.map((trait) => <span key={trait}>{trait}</span>)}
              </div>
              <div className="result-metrics">
                <span>{result.metrics.analyzedTransactions} of up to {result.sampleLimit} recent transactions</span>
                <span>Observed dates: {formatDate(result.metrics.oldestObservedAt)} – {formatDate(result.metrics.newestObservedAt)}</span>
              </div>
              <div className="result-actions">
                <button type="button" onClick={() => downloadVerdict(result)}>Download card</button>
                <button type="button" onClick={() => void shareResult()}>Share verdict</button>
              </div>
              <button type="button" className="again-button" onClick={() => { setResult(null); setError(''); setShareMessage('') }}>
                Check another wallet
              </button>
              {shareMessage && <p className="share-message" role="status">{shareMessage}</p>}
            </div>
          ) : (
            <div className="archive-card">
              <div className="archive-top">
                <span>NORTH POLE ARCHIVES</span>
                <span>HELIUS</span>
              </div>
              <div className="portrait">
                <div className="portrait-sun">
                  <div className="wallet-face">
                    <div className="hat"><span /></div>
                    <div className="face">
                      <span className="eye left" />
                      <span className="eye right" />
                      <span className="beard" />
                    </div>
                  </div>
                </div>
              </div>
              <div className="stamp">
                <span>CLASSIFIED</span>
                <strong>ELIGIBILITY</strong>
                <span>PENDING REVIEW</span>
              </div>
              <p>YOUR ON-CHAIN HISTORY<br />IS ABOUT TO BE JUDGED</p>
            </div>
          )}
        </div>
      </section>

      <footer className="footer">
        <span>AN OFFICIAL SANTA’S LIST ACTIVITY</span>
        <span className="footer-snow"><Snowflake /> ENTERTAINMENT ONLY · NO FINANCIAL OR SECURITY ADVICE</span>
      </footer>
    </main>
  )
}
