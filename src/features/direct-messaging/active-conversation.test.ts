import { describe, expect, it } from 'vitest'
import {
  isConversationActive,
  setActiveConversation,
} from './active-conversation'

describe('isConversationActive', () => {
  it('chỉ im lặng với push chat của hội thoại đang mở', () => {
    const data = { type: 'chat', conversationId: 'c1' }
    expect(isConversationActive(data)).toBe(false)
    setActiveConversation('c1')
    expect(isConversationActive(data)).toBe(true)
    expect(isConversationActive({ type: 'chat', conversationId: 'c2' })).toBe(
      false
    )
    expect(isConversationActive({ type: 'other', conversationId: 'c1' })).toBe(
      false
    )
    setActiveConversation(null)
    expect(isConversationActive(data)).toBe(false)
  })
})
