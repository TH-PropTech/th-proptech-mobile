import { describe, expect, it } from 'vitest'
import { toAreaString, toDigitString } from './edit-prefill'

describe('toDigitString', () => {
  it.each([
    [15000000, '15000000'],
    ['15.000.000 ₫', '15000000'],
    [0, ''],
    [NaN, ''],
    [undefined, ''],
    [null, ''],
  ])('%j -> %j', (input, expected) => {
    expect(toDigitString(input)).toBe(expected)
  })
})

describe('toAreaString', () => {
  it.each([
    [65, '65'],
    [65.5, '65.5'],
    ['65 m²', '65'],
    ['65,5 m²', '65.5'],
    ['abc', ''],
    [undefined, ''],
    [0, ''],
  ])('%j -> %j', (input, expected) => {
    expect(toAreaString(input)).toBe(expected)
  })
})
