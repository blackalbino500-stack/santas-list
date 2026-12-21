import { useEffect, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import './App.css'
import type { WalletAnalysis } from './wallet-types'
import { downloadVerdict, shareVerdict } from './verdict-card.mjs'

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

function RudyMascot({ personalityId }: { personalityId: string }) {
  const mood = personalityId === 'christmas-ghost' ? 'sleepy' : personalityId === 'chain-scholar' ? 'curious' : 'happy'
  const reaction = mood === 'sleepy'
    ? 'Rudy is peacefully snoozing beside this quiet sample.'
    : mood === 'curious'
      ? 'Rudy is studying these on-chain clues.'
      : 'Rudy is celebrating this wallet personality.'

  return (
    <div className={`rudy rudy-${mood}`} role="img" aria-label={reaction}>
      <svg viewBox="0 0 180 190" aria-hidden="true">
        <path className="rudy-antlers" d="M56 46C34 28 37 15 42 8m-7 12L22 15m15 17-17 1m104 13c22-18 19-31 14-38m7 12 13-7m-15 19 17 1" />
        <path className="rudy-ear" d="M47 58C25 35 13 47 24 68l24 17m85-27c22-23 34-11 23 10l-24 17" />
        <ellipse className="rudy-head" cx="90" cy="93" rx="59" ry="64" />
        <ellipse className="rudy-muzzle" cx="90" cy="119" rx="37" ry="25" />
        <ellipse className="rudy-eye" cx="69" cy="86" rx="5" ry="7" />
        <ellipse className="rudy-eye" cx="111" cy="86" rx="5" ry="7" />
        <circle className="rudy-nose" cx="90" cy="105" r="11" />
        <path className="rudy-scarf" d="M38 143q52 26 104 0l-10 23q-42 21-84 0z" />
        <path className="rudy-scarf-tag" d="m105 151 19 2-4 23-19-7z" />
      </svg>
      <span>RUDY</span>
    </div>
  )
}

function ScoreRing({ score }: { score: number | null }) {
  const [displayedScore, setDisplayedScore] = useState(score ?? 0)

  useEffect(() => {
    if (score === null || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let frame = 0
    const startedAt = performance.now()
    const duration = 1100
    const animate = (now: number) => {
      const progress = Math.min((now - startedAt) / duration, 1)
      const eased = 1 - (1 - progress) ** 4
      setDisplayedScore(Math.round(score * eased))
      if (progress < 1) frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [score])

  const scoreStyle = { '--score-angle': `${displayedScore * 3.6}deg` } as CSSProperties
  return (
    <div className="score-ring" style={scoreStyle} aria-label={score === null ? 'Score unknown' : `Cheer score ${displayedScore} out of 100`}>
      <span className="score-number">{score === null ? '—' : displayedScore}</span>
      <span className="score-caption">CHEER SCORE</span>
    </div>
  )
}

function formatDate(timestamp: number | null) {
  if (timestamp === null) return 'Unknown'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(timestamp * 1000)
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
      setShareMessage(caught instanceof Error ? 'Sharing is unavailable in this browser. Download the PNG card instead.' : 'Sharing is unavailable. Download the PNG card instead.')
    }
  }

  async function downloadResult() {
    if (!result) return
    setShareMessage('')
    try {
      await downloadVerdict(result)
      setShareMessage('Your PNG verdict card is ready.')
    } catch {
      setShareMessage('Could not render the card in this browser. Try the share button instead.')
    }
  }

  return (
    <main className="page">
      <div className="snowfall" aria-hidden="true" />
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

        <div className={`hero-art ${result ? 'has-result' : ''}`} aria-label="North Pole archive card">
          <Snowflake className="corner-snowflake top-left" />
          <Snowflake className="corner-snowflake bottom-right" />

          {isChecking ? (
            <div className="loading-card" role="status" aria-live="polite">
              <span className="loader" />
              <strong>CONSULTING THE LEDGER</strong>
              <span>Fetching the latest transaction sample...</span>
              <div className="loading-sparkles" aria-hidden="true">✦　✧　✦</div>
            </div>
          ) : result ? (
            <div className="result-card" key={result.wallet}>
              <div className="gift-reveal" aria-hidden="true">
                <span className="gift-lid" />
                <span className="gift-box"><i /></span>
              </div>
              <div className="result-content" aria-live="polite">
                <div className="result-head">
                  <span>OFFICIAL VERDICT</span>
                  <span>HELIUS · RECENT SAMPLE</span>
                </div>
                <div className="result-topline">
                  <ScoreRing score={result.score} />
                  <div className="result-personality">
                    <p className="wallet-id">{result.wallet}</p>
                    <h2>{result.personality.name}</h2>
                    <p className="personality-label">{result.personality.label}</p>
                    <p className="personality-verdict">{result.personality.verdict}</p>
                  </div>
                  <RudyMascot personalityId={result.personality.id} />
                </div>
                <p className="personality-reason">{result.personality.reason}</p>
                <p className="score-explanation">{result.scoreExplanation}</p>
                {result.scoreBreakdown && (
                  <p className="score-breakdown">
                    Score: base +{result.scoreBreakdown.neutralStartingPoints} · swaps +{result.scoreBreakdown.swapActivity} · NFT +{result.scoreBreakdown.nftActivity} · staking +{result.scoreBreakdown.stakingActivity} · variety +{result.scoreBreakdown.categoryVariety}
                  </p>
                )}
                <div className="traits">
                  {result.personality.traits.map((trait) => <span key={trait}>{trait}</span>)}
                </div>
                <div className="result-metrics">
                  <span>{result.metrics.analyzedTransactions} of up to {result.sampleLimit} recent transactions · {result.metrics.classifiedTransactions} typed</span>
                  <span>Swap {result.metrics.swapTransactions} · NFT {result.metrics.nftTransactions} · Stake {result.metrics.stakingTransactions} · Transfer {result.metrics.transferTransactions}</span>
                  <span>Observed dates: {formatDate(result.metrics.oldestObservedAt)} – {formatDate(result.metrics.newestObservedAt)}</span>
                </div>
                <div className="coverage-block">
                  <div className="coverage-label">
                    <span>{result.confidence.level.toUpperCase()} CONFIDENCE</span>
                    <strong>{result.confidence.percent}%</strong>
                  </div>
                  <div className="coverage-track" role="meter" aria-label="Personality confidence" aria-valuemin={0} aria-valuemax={100} aria-valuenow={result.confidence.percent}>
                    <span style={{ width: `${result.confidence.percent}%` }} />
                  </div>
                  <p>{result.confidence.reason} Sample capacity {result.dataCoverage.sampleCapacityPercent}% of 100; this is not lifetime-history coverage.</p>
                </div>
                <div className="result-actions">
                  <button type="button" onClick={() => void downloadResult()}>Download PNG card</button>
                  <button type="button" onClick={() => void shareResult()}>Share verdict</button>
                </div>
                <button type="button" className="again-button" onClick={() => { setResult(null); setError(''); setShareMessage('') }}>
                  Check another wallet
                </button>
                {shareMessage && <p className="share-message" role="status">{shareMessage}</p>}
              </div>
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
