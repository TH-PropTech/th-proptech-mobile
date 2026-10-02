import { describe, expect, it } from 'vitest'
import {
  ledgerNetworkLabel,
  shouldShowBlockNumber,
} from './ledger-evidence-state'

describe('ledger evidence presentation', () => {
  it('labels network and hides simulation block numbers', () => {
    expect(ledgerNetworkLabel('simulation')).toBe('simulation')
    expect(ledgerNetworkLabel('fabric')).toBe('Fabric')
    expect(shouldShowBlockNumber('simulation', 12)).toBe(false)
    expect(shouldShowBlockNumber('fabric', 12)).toBe(true)
  })
})
