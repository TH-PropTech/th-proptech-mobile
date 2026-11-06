import { describe, expect, it } from 'vitest'
import { parseWholeNumber, validateHandoverForm } from './handover-form-state'

const valid = {
  electricity: '1200',
  water: '85',
  keyCount: '2',
}

describe('validateHandoverForm', () => {
  it('accepts readings with photos for both meters', () => {
    expect(validateHandoverForm(valid)).toEqual({})
  })

  it('rejects non-integer or negative readings', () => {
    const errors = validateHandoverForm({
      ...valid,
      electricity: '12.5',
      water: '-3',
      keyCount: '',
    })
    expect(Object.keys(errors).sort()).toEqual([
      'electricity',
      'keyCount',
      'water',
    ])
  })
})

describe('parseWholeNumber', () => {
  it('parses digits only', () => {
    expect(parseWholeNumber(' 42 ')).toBe(42)
    expect(parseWholeNumber('4a')).toBeNull()
  })
})
