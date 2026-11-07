import { describe, expect, it } from 'vitest'
import {
  buildHandoverInput,
  parseWholeNumber,
  validateHandoverForm,
} from './handover-form-state'

const valid = {
  electricity: '1200',
  water: '85',
  keyCount: '2',
  electricityPhotoCount: 1,
  waterPhotoCount: 2,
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

  it('blocks submit when electricity meter photos are missing', () => {
    expect(
      validateHandoverForm({ ...valid, electricityPhotoCount: 0 })
    ).toEqual({
      electricityPhotos: 'Vui lòng tải ít nhất một ảnh công tơ điện.',
    })
  })

  it('blocks submit when water meter photos are missing', () => {
    expect(validateHandoverForm({ ...valid, waterPhotoCount: 0 })).toEqual({
      waterPhotos: 'Vui lòng tải ít nhất một ảnh công tơ nước.',
    })
  })
})

describe('buildHandoverInput', () => {
  it('always includes meter photos for both kinds', () => {
    const photos = {
      electricity: ['https://cdn.example/e.jpg'],
      water: ['https://cdn.example/w.jpg'],
    }
    expect(
      buildHandoverInput(
        { electricity: '10', water: '3', keyCount: '2', notes: '  ' },
        photos
      )
    ).toEqual({ electricity: 10, water: 3, keyCount: 2, meterPhotos: photos })
  })
})

describe('parseWholeNumber', () => {
  it('parses digits only', () => {
    expect(parseWholeNumber(' 42 ')).toBe(42)
    expect(parseWholeNumber('4a')).toBeNull()
  })
})
