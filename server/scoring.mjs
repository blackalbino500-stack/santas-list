const TYPE_UNKNOWN_VALUES = new Set(['', 'UNKNOWN', 'UNCLASSIFIED'])

function isKnownType(type) {
  return typeof type === 'string' && !TYPE_UNKNOWN_VALUES.has(type.trim().toUpperCase())
}

function countWhere(transactions, predicate) {
  return transactions.filter((transaction) => predicate(
    typeof transaction?.type === 'string' ? transaction.type.trim().toUpperCase() : '',
  )).length
}

export function deriveMetrics(transactions) {
  if (!Array.isArray(transactions)) {
    throw new TypeError('Transactions must be an array')
  }

  const timestamps = transactions
    .map((transaction) => transaction?.timestamp)
    .filter((timestamp) => Number.isFinite(timestamp) && timestamp > 0)
    .map((timestamp) => Math.floor(timestamp))

  const swapTransactions = countWhere(transactions, (type) => type === 'SWAP')
  const nftTransactions = countWhere(transactions, (type) => type.includes('NFT'))
  const stakingTransactions = countWhere(transactions, (type) => type.includes('STAKE'))
  const transferTransactions = countWhere(transactions, (type) => type === 'TRANSFER')
  const observedCategories = [
    ...(swapTransactions > 0 ? ['swap'] : []),
    ...(nftTransactions > 0 ? ['nft'] : []),
    ...(stakingTransactions > 0 ? ['staking'] : []),
  ]

  return {
    analyzedTransactions: transactions.length,
    classifiedTransactions: transactions.filter((transaction) => isKnownType(transaction?.type)).length,
    unclassifiedTransactions: transactions.length
      - transactions.filter((transaction) => isKnownType(transaction?.type)).length,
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
  if (metrics.analyzedTransactions === 0 || metrics.observedCategories.length === 0) {
    return null
  }

  return Math.min(80, 50 + metrics.observedCategories.length * 10)
}

export function buildPersonality(metrics) {
  if (metrics.analyzedTransactions === 0) {
    return {
      name: 'No Footprints Yet',
      label: 'No recent transactions found in the analyzed sample',
      verdict: 'No list verdict yet',
      traits: ['No transaction history was returned for this wallet'],
    }
  }

  const categoryCounts = [
    { key: 'swap', count: metrics.swapTransactions },
    { key: 'nft', count: metrics.nftTransactions },
    { key: 'staking', count: metrics.stakingTransactions },
  ]
  const observed = categoryCounts.filter(({ count }) => count > 0)

  if (observed.length === 0) {
    return {
      name: 'The Mystery Visitor',
      label: 'Activity observed, but no supported personality signals found',
      verdict: 'Santa needs more clues',
      traits: [
        `${metrics.analyzedTransactions} transaction${metrics.analyzedTransactions === 1 ? '' : 's'} analyzed`,
        `${metrics.unclassifiedTransactions} transaction${metrics.unclassifiedTransactions === 1 ? '' : 's'} with unclassified type`,
      ],
    }
  }

  if (observed.length > 1) {
    return {
      name: 'The All-Season Elf',
      label: 'More than one activity category appeared in the sample',
      verdict: 'A little bit of everything',
      traits: observed.map(({ key, count }) => {
        const category = key === 'nft' ? 'NFT' : key
        return `${count} ${category} transaction${count === 1 ? '' : 's'} observed`
      }),
    }
  }

  const [primary] = observed
  const descriptions = {
    swap: {
      name: 'The Sleigh Swap Navigator',
      label: 'Swap-tagged transactions appeared in the sample',
      verdict: 'A merry market explorer',
    },
    nft: {
      name: 'The Ornament Archivist',
      label: 'NFT-tagged transactions appeared in the sample',
      verdict: 'Curating a little on-chain cheer',
    },
    staking: {
      name: 'The Snowbank Steward',
      label: 'Stake-tagged transactions appeared in the sample',
      verdict: 'Keeping a steady winter watch',
    },
  }
  const personality = descriptions[primary.key]

  return {
    ...personality,
    traits: [`${primary.count} ${primary.key === 'nft' ? 'NFT' : primary.key} transaction${primary.count === 1 ? '' : 's'} observed`],
  }
}

export function analyzeTransactions(transactions) {
  const metrics = deriveMetrics(transactions)
  return {
    metrics,
    score: scoreWallet(metrics),
    personality: buildPersonality(metrics),
  }
}
