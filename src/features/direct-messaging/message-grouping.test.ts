import { describe, expect, it } from 'vitest'
import type { ChatMessage } from './chat-api'
import { formatDateDivider, groupMessages } from './message-grouping'

const makeMessage = (
  id: string,
  senderId: string,
  createdAt: string,
  clientMessageId = `cid-${id}`
): ChatMessage => ({
  id,
  conversationId: 'c1',
  senderId,
  content: `Msg ${id}`,
  clientMessageId,
  createdAt,
})

describe('mobile message-grouping', () => {
  const now = new Date(2026, 11, 12, 16, 0, 0)

  it('định dạng nhãn ngày Hôm nay, Hôm qua và dd/MM/yyyy', () => {
    const today = new Date(2026, 11, 12, 9, 30, 0).toISOString()
    const yesterday = new Date(2026, 11, 11, 21, 0, 0).toISOString()
    const older = new Date(2026, 10, 5, 14, 0, 0).toISOString()

    expect(formatDateDivider(today, now)).toBe('Hôm nay')
    expect(formatDateDivider(yesterday, now)).toBe('Hôm qua')
    expect(formatDateDivider(older, now)).toBe('05/11/2026')
  })

  it('gom nhóm các tin liên tiếp cùng phút và luôn hiện trạng thái khi pending/failed', () => {
    const t1 = new Date(2026, 11, 12, 13, 28, 5).toISOString()
    const t2 = new Date(2026, 11, 12, 13, 28, 25).toISOString()
    const t3 = new Date(2026, 11, 12, 13, 28, 55).toISOString()

    const result = groupMessages(
      [
        makeMessage('1', 'u1', t1, 'cid-1'),
        makeMessage('2', 'u1', t2, 'cid-2'),
        makeMessage('3', 'u1', t3, 'cid-3'),
      ],
      { failed: new Set(['cid-1']), now }
    )

    expect(result.map(r => r.isGroupStart)).toEqual([true, false, false])
    expect(result.map(r => r.showTimestamp)).toEqual([true, false, true])
  })
})
