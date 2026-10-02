import { describe, expect, it } from 'vitest'
import { resolveContractHandoffId } from './rental-application-handoff'

describe('rental application contract handoff', () => {
  it('uses the server contract id without requiring an ObjectId-shaped value', () => {
    expect(resolveContractHandoffId('contract-demo-1')).toBe('contract-demo-1')
    expect(resolveContractHandoffId('  ')).toBeNull()
  })
})
