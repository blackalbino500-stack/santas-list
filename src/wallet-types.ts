export type WalletAnalysis = {
  wallet: string
  sampleLimit: number
  score: number | null
  scoreBreakdown: {
    neutralStartingPoints: number
    swapActivity: number
    nftActivity: number
    stakingActivity: number
    categoryVariety: number
  } | null
  scoreExplanation: string
  personality: {
    id: string
    name: string
    label: string
    verdict: string
    reason: string
    traits: string[]
  }
  confidence: {
    level: 'high' | 'moderate' | 'limited'
    percent: number
    reason: string
  }
  dataCoverage: {
    analyzedTransactions: number
    sampleLimit: number
    sampleCapacityPercent: number
    classifiedTransactions: number
    unclassifiedTransactions: number
    classificationPercent: number | null
    note: string
  }
  metrics: {
    analyzedTransactions: number
    classifiedTransactions: number
    unclassifiedTransactions: number
    classificationPercent: number | null
    sampleLimit: number
    sampleCapacityPercent: number
    swapTransactions: number
    nftTransactions: number
    stakingTransactions: number
    transferTransactions: number
    observedCategories: string[]
    oldestObservedAt: number | null
    newestObservedAt: number | null
  }
}
