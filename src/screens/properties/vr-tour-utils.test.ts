import { describe, expect, it } from 'vitest'
import {
  DEFAULT_360_IMAGES,
  filterAllowedImageUrls,
  resolveImages360,
  safeJsonForScript,
} from './vr-tour-utils'

describe('vr-tour-utils', () => {
  it('escapes script breakout characters', () => {
    const lineSep = String.fromCodePoint(0x2028)
    const paraSep = String.fromCodePoint(0x2029)
    const unsafe = `</script><b>&${lineSep}${paraSep}`
    const out = safeJsonForScript([unsafe])
    expect(out.includes('<')).toBe(false)
    expect(out.includes('>')).toBe(false)
    expect(out.includes('&')).toBe(false)
    expect(out.includes(lineSep)).toBe(false)
    expect(out.includes(paraSep)).toBe(false)
    expect(JSON.parse(out)).toEqual([unsafe])
  })
  it('allows only https urls on the storage host', () => {
    const ok =
      'https://thproptech-bucket.s3.ap-southeast-1.amazonaws.com/seed/b.png'
    expect(
      filterAllowedImageUrls([
        ok,
        'http://thproptech-bucket.s3.ap-southeast-1.amazonaws.com/seed/a.png',
        'https://thproptech-bucket.s3.ap-southeast-1.amazonaws.com.evil.com/seed/a.png',
        'https://res.cloudinary.com/a/b.png',
        'https://evil.com/x.png',
        'javascript:1',
        5,
      ])
    ).toEqual([ok])
  })
  it('falls back to defaults when nothing valid', () => {
    expect(resolveImages360('["https://evil.com/a.png"]')).toEqual(
      DEFAULT_360_IMAGES
    )
    expect(resolveImages360('not json [')).toEqual(DEFAULT_360_IMAGES)
  })
})
