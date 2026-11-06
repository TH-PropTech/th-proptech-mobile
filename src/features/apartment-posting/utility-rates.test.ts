import { describe, expect, it } from 'vitest'
import { nextUtilityRates, utilityRatesProblem } from './utility-rates'

const base = { electricityPerKwh: 3500, waterPerM3: 0, serviceFeeMonthly: 0 }

describe('nextUtilityRates', () => {
  it('fills the other rates with 0 when one is typed', () => {
    expect(nextUtilityRates(undefined, { electricityPerKwh: 3500 })).toEqual(
      base
    )
  })

  it('returns undefined when everything is cleared', () => {
    expect(nextUtilityRates(base, { electricityPerKwh: 0 })).toBeUndefined()
  })

  it('keeps a note-only entry and drops a blank note', () => {
    expect(nextUtilityRates(undefined, { note: 'công tơ riêng' })?.note).toBe(
      'công tơ riêng'
    )
    expect(
      nextUtilityRates({ ...base, note: 'x' }, { note: '  ' })
    ).not.toHaveProperty('note')
  })
})

describe('utilityRatesProblem', () => {
  it('accepts undefined and in-range values', () => {
    expect(utilityRatesProblem(undefined)).toBeNull()
    expect(utilityRatesProblem(base)).toBeNull()
  })

  it('rejects negative and too large', () => {
    expect(utilityRatesProblem({ ...base, electricityPerKwh: -1 })).toBe(
      'Đơn giá điện không được âm'
    )
    expect(
      utilityRatesProblem({ ...base, serviceFeeMonthly: 10_000_001 })
    ).toBe('Đơn giá dịch vụ vượt mức cho phép')
  })
})
