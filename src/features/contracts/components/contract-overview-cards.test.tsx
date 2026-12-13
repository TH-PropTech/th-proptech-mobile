import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import type { MobileContract } from '../api/contracts-api'
import { ContractSummaryCard } from './contract-overview-cards'

vi.mock('react-native', () => ({
  Pressable: 'Pressable',
  Share: { share: vi.fn() },
  Text: 'Text',
  View: 'View',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('@/shared/ui/badge', () => ({ Badge: 'Badge' }))
vi.mock('@/shared/ui/card', () => ({ Card: 'Card' }))

function makeContract(overrides: Partial<MobileContract> = {}): MobileContract {
  return {
    _id: 'c-1',
    contractCode: 'HD-2026-001',
    propertyTitle: 'Vinhomes Central Park - Studio #3005',
    status: 'active',
    tenantId: 't-1',
    landlordId: 'l-1',
    monthlyRent: 8_000_000,
    deposit: 16_000_000,
    signedByTenant: true,
    signedByLandlord: true,
    contractHash: null,
    blockchainAddress: null,
    ...overrides,
  }
}

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function renderSummary(contract: MobileContract): ReactTestRenderer {
  let tree!: ReactTestRenderer
  act(() => {
    tree = create(createElement(ContractSummaryCard, { contract }))
  })
  return tree
}

describe('ContractSummaryCard', () => {
  it.each([
    ['active', 'success'],
    ['cancelled', 'danger'],
    ['awaiting-signature', 'warning'],
  ] as const)(
    'maps status "%s" to Badge variant "%s"',
    (status, expectedVariant) => {
      const tree = renderSummary(makeContract({ status }))
      const badge = tree.root.findByType('Badge' as never)
      expect(badge.props.variant).toBe(expectedVariant)
    }
  )
})
