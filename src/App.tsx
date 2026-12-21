import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'

type Result = {
  name: string
  label: string
  score: number
  verdict: string
  traits: string[]
}

const personalities: Result[] = [
  {
    name: 'The Meme Magnate',
    label: 'Certified Degenerate',
    score: 78,
    verdict: 'Naughty with excellent taste',
    traits: ['Diamond hands', 'Too many tabs', 'Pump.fun regular'],
  },
  {
    name: 'The Solana Scholar',
    label: 'Chain Whisperer',
    score: 94,
    verdict: 'Suspiciously nice',
    traits: ['Early adopter', 'Staking wisely', 'Gas fee minimalist'],
  },
  {
    name: 'The Jolly Collector',
    label: 'Vault of Wonders',
    score: 88,
    verdict: 'Nice on-chain citizen',
    traits: ['Art appreciator', 'Patient trader', 'Rare finds only'],
  },
  {
    name: 'The Holiday HODLer',
    label: 'Diamond Hand Elf',
    score: 82,
    verdict: 'Nice, mostly',
    traits: ['Long-term thinker', 'Low maintenance', 'No floor-selling'],
  },
]

function Snowflake({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20 3v34M7.2 11.5l25.6 17M32.8 11.5l-25.6 17M20 8l-5 5M20 8l5 5M20 32l-5-5M20 32l5-5M10 14l-7 1M10 14l2-6M30 26l7-1M30 26l-2 6M30 14l7 1M30 14l-2-6M10 26l-7-1M10 26l2 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function WalletIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7.5h14.5a1.5 1.5 0 0 1 1.5 1.5v9H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h12v3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 12h4v3h-4a1.5 1.5 0 0 1 0-3Z" fill="currentColor" />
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

function hashAddress(address: string) {
  let hash = 0
  for (let i = 0; i < address.length; i += 1) {
    hash = (hash * 31 + address.charCodeAt(i)) >>> 0
  }
  return hash
}

function truncateAddress(address: string) {
  if (address.length <= 12) return address
  return `${address.slice(0, 5)}...${address.slice(-5)}`
}

export default function App() {
  const [address, setAddress] = useState('')
  const [submittedAddress, setSubmittedAddress] = useState('')
  const [isChecking, setIsChecking] = useState(false)

  const result = useMemo(() => {
    if (!submittedAddress) return null
    const hash = hashAddress(submittedAddress)
    return personalities[hash % personalities.length]
  }, [submittedAddress])

  function checkAddress(event: FormEvent) {
    event.preventDefault()
    const cleanAddress = address.trim()
    if (!cleanAddress) return

    setSubmittedAddress('')
    setIsChecking(true)
    window.setTimeout(() => {
      setSubmittedAddress(cleanAddress)
      setIsChecking(false)
    }, 850)
  }

  function connectWallet() {
    setAddress('7xKX9WqP3vM5nR2tL8cH4dA1sF6gJ0bN')
  }

  return (
    <main className="page">
      <header className="header">
        <a className="brand" href="#" aria-label="Santa's List home">
          <span className="brand-mark"><Snowflake /></span>
          <span>SANTA’S LIST</span>
        </a>
        <button className="connect-button" type="button" onClick={connectWallet}>
          <WalletIcon />
          <span>Connect Wallet</span>
        </button>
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
              />
              <button className="check-button" type="submit" disabled={!address.trim() || isChecking}>
                {isChecking ? 'Checking...' : 'Check the list'}
                {!isChecking && <ChevronIcon />}
              </button>
            </div>
          </form>
        </div>

        <div className="hero-art" aria-label="North Pole archive card">
          <Snowflake className="corner-snowflake top-left" />
          <Snowflake className="corner-snowflake bottom-right" />

          {result ? (
            <div className="result-card" aria-live="polite">
              <div className="result-head">
                <span>OFFICIAL VERDICT</span>
                <span>#{hashAddress(submittedAddress).toString().slice(-4).padStart(4, '0')}</span>
              </div>
              <div className="stamp small">
                <span>WALLET</span>
                <strong>{result.verdict.includes('Naughty') ? 'NAUGHTY' : 'NICE'}</strong>
                <span>LIST</span>
              </div>
              <p className="wallet-id">{truncateAddress(submittedAddress)}</p>
              <h2>{result.name}</h2>
              <p className="personality-label">{result.label}</p>
              <div className="traits">
                {result.traits.map((trait) => <span key={trait}>{trait}</span>)}
              </div>
              <button type="button" className="again-button" onClick={() => { setSubmittedAddress(''); setAddress('') }}>
                Check another wallet
              </button>
            </div>
          ) : (
            <div className="archive-card">
              <div className="archive-top">
                <span>NORTH POLE ARCHIVES</span>
                <span>2025</span>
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
        <span className="footer-snow"><Snowflake /> NO COOKIES. ONLY COAL.</span>
      </footer>
    </main>
  )
}
