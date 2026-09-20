import { describe, expect, it } from 'vitest'
import { APARTMENT_CATEGORIES } from './apartment-categories'

describe('apartment categories', () => {
  it('only offers apartments: chung cư and chung cư mini / căn hộ dịch vụ', () => {
    expect(APARTMENT_CATEGORIES).toEqual([
      'Căn hộ chung cư',
      'Chung cư mini, căn hộ dịch vụ',
    ])
  })
})
