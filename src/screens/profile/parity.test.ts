import { describe, expect, it } from 'vitest'
import parityFixtures from './profile-parity.fixtures.json'
import {
  progressFlags,
  computeContractProgressPercent,
  contractToBills,
  buildMonthlyCostBreakdown,
} from './rental-journey'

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

      it('generates bills matching expected list and statuses', () => {
        const bills = contractToBills(scenario.contract as never)
        expect(bills.length).toBe(scenario.expected.bills.length)

        scenario.expected.bills.forEach((expectedBill, index) => {
          const actualBill = bills[index]
          expect(actualBill).toBeDefined()
          expect(actualBill?.id).toBe(expectedBill.id)
          expect(actualBill?.title).toBe(expectedBill.title)
          expect(actualBill?.title).not.toContain(
            scenario.contract.contractCode
          )
          expect(actualBill?.amount).toBe(expectedBill.amount)
          expect(actualBill?.status).toBe(expectedBill.status)
        })
      })

      it('builds monthly cost breakdown matching expected items', () => {
        const bills = contractToBills(scenario.contract as never)
        const breakdown = buildMonthlyCostBreakdown(
          scenario.contract as never,
          bills
        )
        expect(breakdown.length).toBe(scenario.expected.costBreakdown.length)

        scenario.expected.costBreakdown.forEach((expectedCost, index) => {
          const actualCost = breakdown[index]
          expect(actualCost).toBeDefined()
          expect(actualCost?.key).toBe(expectedCost.key)
          expect(actualCost?.label).toBe(expectedCost.label)
          expect(actualCost?.amount).toBe(expectedCost.amount)
        })
      })
    })
  })

  it('verifies contract for active lease with 500k rent renders single 500k cost item and 80% progress', () => {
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

    const bills = contractToBills(activeContract)
    const breakdown = buildMonthlyCostBreakdown(activeContract, bills)

    expect(breakdown).toHaveLength(1)
    expect(breakdown[0]).toMatchObject({
      key: 'rent',
      label: 'Thuê',
      amount: 500000,
    })
    expect(breakdown.some(b => b.amount === 850000)).toBe(false)
    expect(breakdown.some(b => b.amount === 250000)).toBe(false)
    expect(breakdown.some(b => b.amount === 450000)).toBe(false)
  })
})
