const UNKNOWN_TYPES = new Set(['', 'UNKNOWN', 'UNCLASSIFIED', 'OTHER'])
const SAMPLE_LIMIT = 100
const CONFIDENCE_SAMPLE_SIZE = 20

function normalizedType(transaction) {
  return typeof transaction?.type === 'string' ? transaction.type.trim().toUpperCase() : ''
}

function isClassified(transaction) {
  return !UNKNOWN_TYPES.has(normalizedType(transaction))
}

function countWhere(transactions, predicate) {
  return transactions.filter((transaction) => predicate(normalizedType(transaction))).length
}

function getConfidence(classifiedTransactions, analyzedTransactions) {
  if (classifiedTransactions === 0) {
    return {
      level: 'limited',
      percent: 0,
      reason: 'No transactions with a recognized type were returned.',
    }
  }

  const classificationRate = analyzedTransactions === 0
    ? 0
    : classifiedTransactions / analyzedTransactions
  const percent = Math.round(
    Math.min(classifiedTransactions / CONFIDENCE_SAMPLE_SIZE, 1) * classificationRate * 100,
  )

  if (classifiedTransactions >= 15 && classificationRate >= 0.75) {
    return {
      level: 'high',
      percent,
      reason: `${classifiedTransactions} typed transactions; ${Math.round(classificationRate * 100)}% of the sample had a recognized type.`,
    }
  }
  if (classifiedTransactions >= 5 && classificationRate >= 0.5) {
    return {
      level: 'moderate',
      percent,
      reason: `${classifiedTransactions} typed transactions; ${Math.round(classificationRate * 100)}% of the sample had a recognized type.`,
    }
  }
  return {
    level: 'limited',
    percent,
    reason: `${classifiedTransactions} typed transaction${classifiedTransactions === 1 ? '' : 's'} provide limited evidence.`,
  }
}

export function deriveMetrics(transactions) {
  if (!Array.isArray(transactions)) {
    throw new TypeError('Transactions must be an array')
  }

  const timestamps = transactions
    .map((transaction) => transaction?.timestamp)
    .filter((timestamp) => Number.isFinite(timestamp) && timestamp > 0)
    .map((timestamp) => Math.floor(timestamp))
  const classifiedTransactions = transactions.filter(isClassified).length
  const unclassifiedTransactions = transactions.length - classifiedTransactions

  const swapTransactions = countWhere(transactions, (type) => type === 'SWAP')
  const nftTransactions = countWhere(transactions, (type) => type.includes('NFT'))
  const stakingTransactions = countWhere(transactions, (type) => type.includes('STAKE'))
  const transferTransactions = countWhere(transactions, (type) => type === 'TRANSFER')
  const observedCategories = [
    ...(swapTransactions > 0 ? ['swap'] : []),
    ...(nftTransactions > 0 ? ['nft'] : []),
    ...(stakingTransactions > 0 ? ['staking'] : []),
  ]
  const classificationPercent = transactions.length === 0
    ? null
    : Math.round((classifiedTransactions / transactions.length) * 100)

  return {
    analyzedTransactions: transactions.length,
    classifiedTransactions,
    unclassifiedTransactions,
    classificationPercent,
    sampleLimit: SAMPLE_LIMIT,
    sampleCapacityPercent: Math.round((Math.min(transactions.length, SAMPLE_LIMIT) / SAMPLE_LIMIT) * 100),
    swapTransactions,
    nftTransactions,
    stakingTransactions,
    transferTransactions,
    observedCategories,
    oldestObservedAt: timestamps.length > 0 ? Math.min(...timestamps) : null,
    newestObservedAt: timestamps.length > 0 ? Math.max(...timestamps) : null,
  }
}

export function scoreWallet(metrics) {
  if (metrics.classifiedTransactions === 0) return null

  const components = {
    neutralStartingPoints: 50,
    swapActivity: Math.min(metrics.swapTransactions, 5) * 4,
    nftActivity: Math.min(metrics.nftTransactions, 3) * 5,
    stakingActivity: Math.min(metrics.stakingTransactions, 3) * 5,
    categoryVariety: Math.max(0, metrics.observedCategories.length - 1) * 5,
  }
  const score = Math.min(
    100,
    Object.values(components).reduce((total, points) => total + points, 0),
  )

  return {
    value: score,
    components,
    explanation: '50 neutral starting points; +4 per swap (first 5), +5 per NFT-tagged transaction (first 3), +5 per stake-tagged transaction (first 3), and +5 for each observed category beyond the first. Capped at 100. No points are removed for transfers, low balances, or activity frequency.',
  }
}

export function buildPersonality(metrics) {
  if (metrics.analyzedTransactions === 0) {
    return {
      id: 'christmas-ghost',
      name: 'The Christmas Ghost',
      label: 'No transactions appeared in this recent sample',
      verdict: 'A quiet visit from the North Pole',
      reason: 'Helius returned no transactions in the latest sample of up to 100. This does not establish that the wallet has never been active.',
      traits: ['No transactions in the returned sample', 'Older wallet history was not checked'],
    }
  }

  if (metrics.classifiedTransactions === 0) {
    return {
      id: 'unknown-visitor',
      name: 'The Mystery Visitor',
      label: 'Transaction types could not be classified',
      verdict: 'Santa needs clearer clues',
      reason: `Helius returned ${metrics.analyzedTransactions} transaction${metrics.analyzedTransactions === 1 ? '' : 's'}, but none had a recognized type.`,
      traits: [`${metrics.unclassifiedTransactions} unclassified transaction${metrics.unclassifiedTransactions === 1 ? '' : 's'}`],
    }
  }

  const { swapTransactions: swaps, nftTransactions: nfts, stakingTransactions: stakes } = metrics
  const observed = [
    { key: 'swap', count: swaps, label: 'swap-tagged' },
    { key: 'nft', count: nfts, label: 'NFT-tagged' },
    { key: 'staking', count: stakes, label: 'stake-tagged' },
  ].filter(({ count }) => count > 0)
  const activityTraits = observed.map(({ count, label }) =>
    `${count} ${label} transaction${count === 1 ? '' : 's'} observed`,
  )
  const otherRecognizedCount = metrics.classifiedTransactions - swaps - nfts - stakes
  if (otherRecognizedCount > 0) {
    activityTraits.push(`${otherRecognizedCount} other recognized transaction${otherRecognizedCount === 1 ? '' : 's'}`)
  }

  if (swaps >= 5 && swaps >= nfts && swaps >= stakes) {
    return {
      id: 'meme-reindeer',
      name: 'The Meme Reindeer',
      label: 'A swap-happy sleigh pilot',
      verdict: 'The market sleigh is on the move',
      reason: `${swaps} swap-tagged transactions were observed, the leading supported activity in this sample. Token identities are not assessed, so this does not claim meme-token activity.`,
      traits: activityTraits,
    }
  }

  if (stakes > 0 && stakes >= swaps && stakes >= nfts) {
    return {
      id: 'chain-scholar',
      name: 'The Chain Scholar',
      label: 'Stake-tagged activity spotted',
      verdict: 'A thoughtful student of the chain',
      reason: `${stakes} stake-tagged transaction${stakes === 1 ? '' : 's'} were observed${stakes > 1 ? ', the leading activity category' : ''}.`,
      traits: activityTraits,
    }
  }

  if (nfts > 0 && nfts >= swaps) {
    return {
      id: 'digital-collector',
      name: 'The Digital Collector',
      label: 'NFT-tagged activity spotted',
      verdict: 'A keeper of on-chain keepsakes',
      reason: `${nfts} NFT-tagged transaction${nfts === 1 ? '' : 's'} were observed${nfts > swaps ? ', the leading activity category' : ''}.`,
      traits: activityTraits,
    }
  }

  if (swaps > 0) {
    return {
      id: 'sleigh-swap-navigator',
      name: 'The Sleigh Swap Navigator',
      label: 'Swap-tagged activity spotted',
      verdict: 'A merry market explorer',
      reason: `${swaps} swap-tagged transaction${swaps === 1 ? '' : 's'} were observed${swaps > nfts && swaps > stakes ? ', the leading activity category' : ''}. Swaps are treated as neutral activity, not bad behaviour.`,
      traits: activityTraits,
    }
  }

  if (metrics.classifiedTransactions < 3) {
    return {
      id: 'unknown-visitor',
      name: 'The Mystery Visitor',
      label: 'A few clues, but not enough for a strong persona',
      verdict: 'Rudy would like a little more context',
      reason: `${metrics.classifiedTransactions} recognized transaction${metrics.classifiedTransactions === 1 ? '' : 's'} appeared without a supported swap, NFT, or staking signal. This small sample is not enough to suggest a wallet personality.`,
      traits: [`${metrics.classifiedTransactions} recognized transaction${metrics.classifiedTransactions === 1 ? '' : 's'}`, 'No supported activity category identified'],
    }
  }

  return {
    id: 'silent-hodler',
    name: 'The Silent HODLer',
    label: 'A quiet on-chain footprint in this sample',
    verdict: 'Keeping a low profile this season',
    reason: `${metrics.classifiedTransactions} transactions had recognized types, with no swap-, NFT-, or stake-tagged activity in this sample. This does not prove that assets were held or reveal balance changes.`,
    traits: [
      `${metrics.classifiedTransactions} recognized transaction${metrics.classifiedTransactions === 1 ? '' : 's'}`,
      'No swaps, NFT activity, or staking observed in this sample',
    ],
  }
}

export function analyzeTransactions(transactions) {
  const metrics = deriveMetrics(transactions)
  const score = scoreWallet(metrics)
  return {
    metrics,
    score: score?.value ?? null,
    scoreBreakdown: score?.components ?? null,
    scoreExplanation: score?.explanation ?? 'A score is unavailable because no transaction with a recognized type was returned.',
    personality: buildPersonality(metrics),
    confidence: getConfidence(metrics.classifiedTransactions, metrics.analyzedTransactions),
    dataCoverage: {
      analyzedTransactions: metrics.analyzedTransactions,
      sampleLimit: metrics.sampleLimit,
      sampleCapacityPercent: metrics.sampleCapacityPercent,
      classifiedTransactions: metrics.classifiedTransactions,
      unclassifiedTransactions: metrics.unclassifiedTransactions,
      classificationPercent: metrics.classificationPercent,
      note: `At most the latest ${SAMPLE_LIMIT} transactions are sampled. Sample capacity is not lifetime-history coverage.`,
    },
  }
}
