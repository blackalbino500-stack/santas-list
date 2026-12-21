import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeTransactions, deriveMetrics, scoreWallet } from './scoring.mjs'

test('scores only observed behavioral categories and never subtracts for frequent transfers', () => {
  const analysis = analyzeTransactions([
    { type: 'TRANSFER', timestamp: 1_700_000_000 },
    { type: 'TRANSFER', timestamp: 1_700_000_100 },
    { type: 'SWAP', timestamp: 1_700_000_200 },
  ])

  assert.equal(analysis.metrics.transferTransactions, 2)
  assert.equal(analysis.score, 60)
  assert.equal(analysis.personality.name, 'The Sleigh Swap Navigator')
  assert.deepEqual(analysis.personality.traits, ['1 swap transaction observed'])
})

test('adds explainable variety points for distinct observed categories', () => {
  const analysis = analyzeTransactions([
    { type: 'SWAP', timestamp: 1_700_000_000 },
    { type: 'NFT_SALE', timestamp: 1_700_000_100 },
    { type: 'STAKE', timestamp: 1_700_000_200 },
  ])

  assert.equal(analysis.score, 80)
  assert.equal(analysis.personality.name, 'The All-Season Elf')
  assert.deepEqual(analysis.metrics.observedCategories, ['swap', 'nft', 'staking'])
})

test('keeps unsupported and absent activity unknown rather than inventing a score', () => {
  const empty = analyzeTransactions([])
  const unclassified = analyzeTransactions([{ timestamp: 1_700_000_000 }])

  assert.equal(empty.score, null)
  assert.equal(empty.metrics.oldestObservedAt, null)
  assert.equal(empty.personality.name, 'No Footprints Yet')
  assert.equal(unclassified.score, null)
  assert.equal(unclassified.metrics.unclassifiedTransactions, 1)
  assert.equal(unclassified.personality.name, 'The Mystery Visitor')
})

test('returns unknown observation dates when the provider supplies no timestamps', () => {
  const metrics = deriveMetrics([{ type: 'SWAP' }])

  assert.equal(metrics.oldestObservedAt, null)
  assert.equal(metrics.newestObservedAt, null)
  assert.equal(scoreWallet(metrics), 60)
})

test('rejects malformed transaction input', () => {
  assert.throws(() => deriveMetrics(null), { name: 'TypeError' })
})
