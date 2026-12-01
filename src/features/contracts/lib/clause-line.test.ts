import { describe, expect, it } from 'vitest'
import { parseClauseLine } from './clause-line'

describe('parseClauseLine', () => {
  it('bolds a line wrapped in ** and strips the markers', () => {
    expect(parseClauseLine('**5. XÁC NHẬN ĐIỆN TỬ**')).toEqual({
      text: '5. XÁC NHẬN ĐIỆN TỬ',
      emphasis: true,
    })
  })

  it('keeps ordinary lines as they are', () => {
    expect(parseClauseLine('1. Giá thuê')).toEqual({
      text: '1. Giá thuê',
      emphasis: false,
    })
  })
})
