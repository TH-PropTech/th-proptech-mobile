import { describe, expect, it } from 'vitest'
import parityFixtures from './profile-parity.fixtures.json'
import { progressFlags, computeContractProgressPercent } from './rental-journey'

describe('profile parity with fixtures', () => {
  it('has valid fixture version and scenarios', () => {
    expect(parityFixtures.version).toBe('1.0.0')
    expect(parityFixtures.scenarios.length).toBeGreaterThanOrEqual(5)
  })

  parityFixtures.scenarios.forEach(scenario => {
    describe(`Scenario: ${scenario.description} (${scenario.id})`, () => {
      it(`calculates progressPercent as ${scenario.expected.progressPercent}%`, () => {
        const flags = progressFlags(scenario.contract as never)
        const percent = computeContractProgressPercent(flags)
        expect(percent).toBe(scenario.expected.progressPercent)
      })
    })
  })

  it('verifies contract for active lease with 500k rent reaches 80% progress', () => {
    const activeContract = {
      _id: 'c-test',
      contractCode: 'CTR-TEST',
      status: 'active',
      monthlyRent: 500000,
      deposit: 500000,
      signedByTenant: true,
      signedByLandlord: true,
    }

    const flags = progressFlags(activeContract)
    expect(computeContractProgressPercent(flags)).toBe(80)
  })
})
