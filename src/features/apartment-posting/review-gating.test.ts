import { describe, expect, it } from 'vitest'
import { canSubmitListing } from './review-gating'

const ok = {
  agreed: true,
  submitting: false,
  title: 't',
  address: 'a',
  priceMonthly: '1',
}

describe('canSubmitListing', () => {
  it('allows submit when committed and filled', () => {
    expect(canSubmitListing(ok)).toBe(true)
  })

  it.each([
    { agreed: false },
    { submitting: true },
    { title: ' ' },
    { address: '' },
    { priceMonthly: '' },
  ])('blocks for %j', patch => {
    expect(canSubmitListing({ ...ok, ...patch })).toBe(false)
  })
})
