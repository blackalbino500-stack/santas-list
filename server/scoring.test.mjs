import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeTransactions, deriveMetrics, scoreWallet } from './scoring.mjs'

const tx = (type, timestamp = 1_700_000_000) => ({ type, timestamp })

test('awards only explainable positive points and never penalizes transfers or activity volume', () => {
  const fewSwaps = analyzeTransactions([
    tx('TRANSFER'),
    tx('TRANSFER', 1_700_000_100),
    tx('SWAP', 1_700_000_200),
  ])
  const manySwaps = analyzeTransactions(Array.from({ length: 10 }, (_, index) => tx('SWAP', 1_700_000_000 + index)))

  assert.equal(fewSwaps.score, 54)
  assert.equal(fewSwaps.scoreBreakdown.neutralStartingPoints, 50)
  assert.equal(fewSwaps.scoreBreakdown.swapActivity, 4)
  assert.equal(fewSwaps.scoreBreakdown.categoryVariety, 0)
  assert.equal(fewSwaps.metrics.transferTransactions, 2)
  assert.equal(manySwaps.score, 70)
  assert.equal(manySwaps.personality.id, 'meme-reindeer')
  assert.match(fewSwaps.scoreExplanation, /No points are removed for transfers/)
})

test('caps the score at 100 and explains category contributions', () => {
  const analysis = analyzeTransactions([
    ...Array.from({ length: 5 }, (_, index) => tx('SWAP', 1_700_000_000 + index)),
    ...Array.from({ length: 3 }, (_, index) => tx('NFT_SALE', 1_700_000_100 + index)),
    ...Array.from({ length: 3 }, (_, index) => tx('STAKE', 1_700_000_200 + index)),
  ])

  assert.equal(analysis.score, 100)
  assert.deepEqual(analysis.scoreBreakdown, {
    neutralStartingPoints: 50,
    swapActivity: 20,
    nftActivity: 15,
    stakingActivity: 15,
    categoryVariety: 10,
  })
})

test('assigns evidence-backed personas for supported activity types', () => {
  const personas = [
    { transactions: [tx('SWAP'), tx('SWAP'), tx('SWAP'), tx('SWAP'), tx('SWAP')], id: 'meme-reindeer' },
    { transactions: [tx('STAKE')], id: 'chain-scholar' },
    { transactions: [tx('NFT_SALE')], id: 'digital-collector' },
    { transactions: [tx('SWAP')], id: 'sleigh-swap-navigator' },
    { transactions: [tx('TRANSFER'), tx('TRANSFER'), tx('CREATE_ACCOUNT')], id: 'silent-hodler' },
  ]

  for (const { transactions, id } of personas) {
    const result = analyzeTransactions(transactions)
    assert.equal(result.personality.id, id)
    assert.ok(result.personality.reason.length > 10)
  }
})

test('does not imply meme-token activity from swap tags alone', () => {
  const result = analyzeTransactions(Array.from({ length: 5 }, () => tx('SWAP')))

  assert.equal(result.personality.id, 'meme-reindeer')
  assert.match(result.personality.reason, /Token identities are not assessed/)
})

test('keeps empty, unclassified, and incomplete evidence unknown rather than inventing activity', () => {
  const empty = analyzeTransactions([])
  const unclassified = analyzeTransactions([{}, { type: 'UNKNOWN' }, { type: 'OTHER' }])
  const incomplete = analyzeTransactions([{ type: 'SWAP' }, {}, { timestamp: 1_700_000_001 }])
  const sparse = analyzeTransactions([tx('TRANSFER')])

  assert.equal(empty.score, null)
  assert.equal(empty.personality.id, 'christmas-ghost')
  assert.match(empty.personality.reason, /does not establish that the wallet has never been active/)
  assert.equal(empty.confidence.percent, 0)
  assert.equal(unclassified.score, null)
  assert.equal(unclassified.personality.id, 'unknown-visitor')
  assert.equal(incomplete.metrics.classifiedTransactions, 1)
  assert.equal(incomplete.metrics.unclassifiedTransactions, 2)
  assert.equal(incomplete.metrics.classificationPercent, 33)
  assert.equal(incomplete.personality.id, 'sleigh-swap-navigator')
  assert.equal(incomplete.confidence.level, 'limited')
  assert.equal(incomplete.dataCoverage.sampleCapacityPercent, 3)
  assert.equal(sparse.personality.id, 'unknown-visitor')
})

test('does not subtract points from a transfer-only wallet and never reads balances', () => {
  const analysis = analyzeTransactions([tx('TRANSFER'), tx('TRANSFER'), tx('TRANSFER')])

  assert.equal(analysis.score, 50)
  assert.equal(analysis.scoreBreakdown.swapActivity, 0)
  assert.equal(analysis.scoreBreakdown.nftActivity, 0)
  assert.equal(analysis.scoreBreakdown.stakingActivity, 0)
  assert.equal(analysis.personality.id, 'silent-hodler')
})

test('reports confidence and date coverage based on returned data only', () => {
  const transactions = Array.from({ length: 20 }, (_, index) =>
    tx('SWAP', 1_700_000_000 + index),
  )
  const analysis = analyzeTransactions(transactions)

  assert.equal(analysis.confidence.level, 'high')
  assert.equal(analysis.confidence.percent, 100)
  assert.equal(analysis.dataCoverage.analyzedTransactions, 20)
  assert.equal(analysis.dataCoverage.sampleCapacityPercent, 20)
  assert.match(analysis.dataCoverage.note, /not lifetime-history coverage/)
  assert.equal(analysis.metrics.oldestObservedAt, 1_700_000_000)
  assert.equal(analysis.metrics.newestObservedAt, 1_700_000_019)
})

test('leaves timestamps unknown when transaction data omits them', () => {
  const metrics = deriveMetrics([{ type: 'SWAP' }])

  assert.equal(metrics.oldestObservedAt, null)
  assert.equal(metrics.newestObservedAt, null)
})

test('rejects malformed transaction input', () => {
  assert.throws(() => deriveMetrics(null), { name: 'TypeError' })
  assert.equal(scoreWallet({ classifiedTransactions: 0 }), null)
})
