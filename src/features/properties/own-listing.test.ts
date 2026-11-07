import { describe, expect, it } from 'vitest'
import { isOwnListing } from './own-listing'

const landlord = {
  id: 'u1',
  fullName: '',
  email: '',
  phone: '',
  avatar: '',
  kycStatus: '',
}

describe('isOwnListing', () => {
  it('true when viewer is the landlord', () => {
    expect(isOwnListing({ landlord }, { id: 'u1' })).toBe(true)
  })
  it('false for another user, missing landlord, or missing user id', () => {
    expect(isOwnListing({ landlord }, { id: 'u2' })).toBe(false)
    expect(isOwnListing({ landlord: null }, { id: 'u1' })).toBe(false)
    expect(isOwnListing({ landlord: { ...landlord, id: '' } }, {})).toBe(false)
  })
})
