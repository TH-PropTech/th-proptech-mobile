import { act, create } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import type { RentalPackage } from '@/domain/types'
import { InitialCostCard } from './initial-cost-card'

vi.mock('react-native', () => ({
  Text: 'Text',
  View: 'View',
  Pressable: 'Pressable',
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const pkg = (months: 12 | 6, rent: number): RentalPackage =>
  ({
    packageId: `p${months}`,
    version: 1,
    durationMonths: months,
    monthlyRent: rent,
    depositPolicy: { type: 'MONTHS_OF_RENT', months: 2 },
    resolvedDepositAmount: rent * 2,
    resolvedHoldingDepositAmount: 5_000_000,
    resolvedSecurityTopUpAmount: rent * 2 - 5_000_000,
    resolvedPrepaidRentAmount: rent,
    status: 'active',
  }) as RentalPackage

const texts = (tree: ReturnType<typeof create>): string =>
  JSON.stringify(tree.toJSON())

describe('InitialCostCard', () => {
  it('shows package total and lets user switch package', () => {
    let tree!: ReturnType<typeof create>
    act(() => {
      tree = create(
        <InitialCostCard
          property={{
            priceMonthly: 13,
            rentalPackages: [pkg(6, 10_000_000), pkg(12, 13_000_000)],
          }}
        />
      )
    })
    expect(texts(tree)).toContain('Tiền cần chuẩn bị khi thuê')
    expect(texts(tree)).toContain('30.000.000')
    const radios = tree.root.findAll(n => n.props.accessibilityRole === 'radio')
    expect(radios).toHaveLength(2)
    act(() => radios[1]!.props.onPress())
    expect(texts(tree)).toContain('39.000.000')
  })

  it('shows estimate note when no package', () => {
    let tree!: ReturnType<typeof create>
    act(() => {
      tree = create(<InitialCostCard property={{ priceMonthly: 13 }} />)
    })
    expect(texts(tree)).toContain('Ước tính từ giá niêm yết')
    expect(texts(tree)).toContain('39.000.000')
  })

  it('renders nothing without valid price or package', () => {
    let tree!: ReturnType<typeof create>
    act(() => {
      tree = create(<InitialCostCard property={{ priceMonthly: 0 }} />)
    })
    expect(tree.toJSON()).toBeNull()
  })
})
