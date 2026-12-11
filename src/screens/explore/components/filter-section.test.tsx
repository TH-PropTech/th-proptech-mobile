import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'
import { FilterSection } from './filter-section'

vi.mock('react-native', () => ({
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  Text: 'Text',
  TextInput: 'TextInput',
  View: 'View',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('@/shared/ui/choice-chip', () => ({ ChoiceChip: 'ChoiceChip' }))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function renderFilterSection(showFilters: boolean): ReactTestRenderer {
  let renderer!: ReactTestRenderer
  act(() => {
    renderer = create(
      createElement(FilterSection, {
        query: '',
        setQuery: vi.fn(),
        triggerSearch: vi.fn(),
        showFilters,
        setShowFilters: vi.fn(),
        onlyAvailable: false,
        setOnlyAvailable: vi.fn(),
        selectedCity: undefined,
        setSelectedCity: vi.fn(),
        maxPrice: undefined,
        setMaxPrice: vi.fn(),
        selectedBeds: undefined,
        setSelectedBeds: vi.fn(),
        selectedAmenities: [],
        setSelectedAmenities: vi.fn(),
        resetFilters: vi.fn(),
      })
    )
  })
  return renderer
}

describe('FilterSection', () => {
  it('renders 4 sm quick chips without 2 PN when advanced panel is closed', () => {
    const renderer = renderFilterSection(false)
    const chips = renderer.root.findAllByType('ChoiceChip' as never)

    expect(chips).toHaveLength(4)
    expect(chips.map(c => c.props.label)).toEqual([
      'Còn trống',
      'TP.HCM',
      'Hà Nội',
      'Dưới 15tr',
    ])
    for (const chip of chips) {
      expect(chip.props.size).toBe('sm')
    }

    const views = renderer.root.findAllByType('View' as never)
    const quickBar = views.find(v =>
      String(v.props.className ?? '').includes('flex-wrap')
    )
    expect(quickBar).toBeDefined()
    expect(quickBar?.props.className).toContain('gap-1.5')
  })

  it('keeps 1 PN, 2 PN, 3 PN chips at default size inside advanced filter panel', () => {
    const renderer = renderFilterSection(true)
    const chips = renderer.root.findAllByType('ChoiceChip' as never)
    const bedChips = chips.filter(c =>
      ['1 PN', '2 PN', '3 PN'].includes(String(c.props.label))
    )

    expect(bedChips).toHaveLength(3)
    for (const chip of bedChips) {
      expect(chip.props.size).toBeUndefined()
    }
  })
})
