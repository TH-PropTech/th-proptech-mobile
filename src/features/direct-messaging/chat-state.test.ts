import { describe, expect, it } from 'vitest'
import type { ChatMessage } from './chat-api'
import { lastSavedMessageId, mergeMessages, parseChatEvent } from './chat-state'

const msg = (over: Partial<ChatMessage>): ChatMessage => ({
  id: 'm1',
  conversationId: 'c1',
  senderId: 'u1',
  content: 'Chào',
  clientMessageId: 'cid-1',
  createdAt: '2026-12-01T00:00:00.000Z',
  ...over,
})

describe('chat-state', () => {
  it('thay tin tạm bằng tin thật, không nhân đôi khi socket báo lại', () => {
    const saved = msg({})
    expect(mergeMessages([msg({ id: 'local-cid-1' })], [saved, saved])).toEqual(
      [saved]
    )
  })

  it('lấy bù từ tin thật cuối, bỏ qua tin tạm', () => {
    expect(
      lastSavedMessageId([
        msg({}),
        msg({ id: 'local-x', clientMessageId: 'x' }),
      ])
    ).toBe('m1')
    expect(lastSavedMessageId([])).toBeUndefined()
  })

  it('bỏ qua sự kiện sai dạng', () => {
    expect(parseChatEvent({ conversationId: 'c1', message: {} })).toBeNull()
    expect(
      parseChatEvent({ conversationId: 'c1', message: msg({}) })
    ).not.toBeNull()
  })
})
