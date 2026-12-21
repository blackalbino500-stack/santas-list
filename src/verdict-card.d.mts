import type { WalletAnalysis } from './wallet-types.js'

export function createVerdictSvg(result: WalletAnalysis, websiteUrl: string): string
export function getVerdictFileName(wallet: string): string
export function renderVerdictPng(
  result: WalletAnalysis,
  options?: {
    documentRef?: Document
    urlApi?: typeof URL
    imageFactory?: () => HTMLImageElement
  },
): Promise<Blob>
export function downloadVerdict(
  result: WalletAnalysis,
  options?: {
    documentRef?: Document
    urlApi?: typeof URL
    pngRenderer?: (result: WalletAnalysis) => Promise<Blob>
    setTimeoutFn?: (callback: () => void, delay: number) => ReturnType<typeof setTimeout>
  },
): Promise<void>
export function shareVerdict(
  result: WalletAnalysis,
  options?: {
    navigatorRef?: Pick<Navigator, 'share' | 'canShare'>
    clipboard?: Pick<Clipboard, 'writeText'>
    pngRenderer?: (result: WalletAnalysis) => Promise<Blob>
    websiteUrl?: string
  },
): Promise<string>
