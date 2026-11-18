import { describe, expect, it } from 'vitest'
import type { MoveOutHandover } from '../api/move-out-api'
import {
  initialExtraDraft,
  moveOutExtraProblem,
  toRecordExtra,
  type MoveOutExtraDraft,
} from './move-out-record-state'

const NOW = new Date(2026, 10, 18, 10)

const draft = (over: Partial<MoveOutExtraDraft> = {}): MoveOutExtraDraft => ({
  handedBackAt: '2026-11-17',
  items: [{ name: ' Tủ lạnh ', quantity: '1', condition: 'good', note: '' }],
  ...over,
})

describe('move-out record extras', () => {
  it('starts from today with no items, or prefills from the handover being revised', () => {
    expect(initialExtraDraft(null, NOW)).toEqual({
      handedBackAt: '2026-11-18',
      items: [],
    })
    const handover = {
      handedBackAt: new Date(2026, 10, 16, 9).toISOString(),
      inventoryItems: [
        {
          name: 'Giường',
          quantity: 2,
          condition: 'damaged',
          conditionAtMoveIn: 'good',
          note: 'Gãy chân',
        },
      ],
    } as unknown as MoveOutHandover
    expect(initialExtraDraft(handover, NOW)).toEqual({
      handedBackAt: '2026-11-16',
      items: [
        {
          name: 'Giường',
          quantity: '2',
          condition: 'damaged',
          note: 'Gãy chân',
        },
      ],
    })
  })

  it('rejects a bad or future date and any item without a name or a whole quantity', () => {
    expect(moveOutExtraProblem(draft(), NOW)).toBeNull()
    const moveIn = new Date(2026, 10, 10, 15, 0).toISOString()
    expect(
      moveOutExtraProblem(draft({ handedBackAt: '2026-11-09' }), NOW, moveIn)
    ).toBe('before-move-in')
    expect(
      moveOutExtraProblem(draft({ handedBackAt: '2026-11-10' }), NOW, moveIn)
    ).toBeNull()
    expect(
      moveOutExtraProblem(draft({ handedBackAt: '2026-11-19' }), NOW)
    ).toBe('invalid-date')
    expect(moveOutExtraProblem(draft({ handedBackAt: 'x' }), NOW)).toBe(
      'invalid-date'
    )
    expect(
      moveOutExtraProblem(
        draft({
          items: [{ name: '', quantity: '1', condition: 'good', note: '' }],
        }),
        NOW
      )
    ).toBe('incomplete-item')
    expect(
      moveOutExtraProblem(
        draft({
          items: [{ name: 'a', quantity: '0', condition: 'good', note: '' }],
        }),
        NOW
      )
    ).toBe('incomplete-item')
    expect(moveOutExtraProblem(draft({ items: [] }), NOW)).toBeNull()
  })

  it('builds the request part with trimmed names and optional notes', () => {
    const extra = toRecordExtra(
      draft({
        items: [
          { name: ' Tủ lạnh ', quantity: '1', condition: 'good', note: '' },
          { name: 'Rèm', quantity: '3', condition: 'missing', note: ' mất 1 ' },
        ],
      }),
      NOW
    )
    expect(extra.handedBackAt).toMatch(/^2026-11-17T/)
    expect(extra.inventoryItems).toEqual([
      { name: 'Tủ lạnh', quantity: 1, condition: 'good' },
      { name: 'Rèm', quantity: 3, condition: 'missing', note: 'mất 1' },
    ])
  })
})
