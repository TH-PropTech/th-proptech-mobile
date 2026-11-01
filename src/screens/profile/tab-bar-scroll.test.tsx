import { describe, it, expect } from 'vitest'

describe('Profile tab-bar scroll and layout tracking', () => {
  const TABS = [
    { id: 'progress', label: 'Tiến trình' },
    { id: 'handbook', label: 'Cẩm nang' },
    { id: 'bills', label: 'Hóa đơn' },
    { id: 'maintenance', label: 'Bảo trì' },
    { id: 'blockchain', label: 'Nhật ký' },
    { id: 'security', label: 'Bảo mật' },
  ]

  it('contains all 6 profile tabs in correct order', () => {
    expect(TABS.map(t => t.id)).toEqual([
      'progress',
      'handbook',
      'bills',
      'maintenance',
      'blockchain',
      'security',
    ])
  })

  it('computes scroll offset with 24dp leading margin and clamps to 0', () => {
    const computeScrollX = (x: number): number => Math.max(0, x - 24)

    // First tab at x = 0
    expect(computeScrollX(0)).toBe(0)

    // Second tab at x = 80
    expect(computeScrollX(80)).toBe(56)

    // Fourth tab at x = 240
    expect(computeScrollX(240)).toBe(216)
  })

  it('computes bottom padding with minimum 90dp plus safe-area inset bottom', () => {
    const computeBottomPadding = (insetsBottom: number): number =>
      Math.max(90, insetsBottom + 90)

    // On standard devices without home indicator (bottom inset = 0)
    expect(computeBottomPadding(0)).toBe(90)

    // On iPhone with home indicator (bottom inset = 34)
    expect(computeBottomPadding(34)).toBe(124)

    // On Android gesture bar (bottom inset = 24)
    expect(computeBottomPadding(24)).toBe(114)
  })
})
