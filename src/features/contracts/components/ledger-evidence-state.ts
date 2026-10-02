export interface LedgerEvidenceEntry {
  id: string
  event: string
  status: string
  txHash?: string | null
  blockNumber?: number | null
}

export function ledgerNetworkLabel(
  networkMode: 'simulation' | 'fabric'
): string {
  return networkMode === 'fabric' ? 'Fabric' : 'simulation'
}

export function shouldShowBlockNumber(
  networkMode: 'simulation' | 'fabric',
  blockNumber: number | null | undefined
): boolean {
  return networkMode === 'fabric' && blockNumber != null
}
