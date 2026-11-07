import { describe, expect, it } from 'vitest'
import type { PropertyDetail, UserProfile } from '@/domain/types'

import { isListingOwner } from './is-listing-owner'

const property = { landlord: { id: 'u1' } } as unknown as PropertyDetail
const user = (id?: string) => ({ id }) as unknown as UserProfile

describe('isListingOwner', () => {
  it('is true when user id equals landlord id', () => {
    expect(isListingOwner(property, user('u1'))).toBe(true)
  })
  it('is false for a different user', () => {
    expect(isListingOwner(property, user('u2'))).toBe(false)
  })
  it('is false when user has no id, even if landlord id is missing', () => {
    expect(isListingOwner(property, user(undefined))).toBe(false)
    expect(isListingOwner({} as PropertyDetail, user(undefined))).toBe(false)
  })
})
