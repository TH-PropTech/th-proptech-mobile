import { describe, expect, it } from 'vitest'
import { parseChatMarkdown, parseInline } from './chat-markdown'
import { chatErrorFromCode, chatErrorFromStatus } from './chat-errors'

describe('parseInline', () => {
  it('splits bold, italic, code and links', () => {
    expect(
      parseInline(
        '**Cọc** là *thỏa thuận* `HĐ` xem [DVC](https://dichvucong.gov.vn)'
      )
    ).toEqual([
      { kind: 'bold', text: 'Cọc' },
      { kind: 'text', text: ' là ' },
      { kind: 'italic', text: 'thỏa thuận' },
      { kind: 'text', text: ' ' },
      { kind: 'code', text: 'HĐ' },
      { kind: 'text', text: ' xem ' },
      { kind: 'link', text: 'DVC', url: 'https://dichvucong.gov.vn' },
    ])
  })

  it('never makes a link from a non-http(s) address and keeps plain asterisks', () => {
    const nodes = parseInline('[xấu](javascript:alert(1)) và 5 * 3 = 15')
    expect(nodes.some(n => n.kind === 'link')).toBe(false)
    expect(nodes.map(n => ('text' in n ? n.text : '')).join('')).toBe(
      '[xấu](javascript:alert(1)) và 5 * 3 = 15'
    )
  })
})

describe('parseChatMarkdown', () => {
  it('builds paragraphs, lists and headings', () => {
    const blocks = parseChatMarkdown(
      '## Quy trình\ndòng 1\ndòng 2\n\n- một\n- hai\n\n1. a\n2. b'
    )
    expect(blocks.map(b => b.kind)).toEqual([
      'heading',
      'paragraph',
      'list',
      'list',
    ])
    const lists = blocks.filter(b => b.kind === 'list')
    expect(lists.map(l => (l.kind === 'list' ? l.ordered : null))).toEqual([
      false,
      true,
    ])
  })
})

describe('chat error classification', () => {
  it('uses different messages for quota, timeout, network and a message that is too long', () => {
    expect(chatErrorFromCode(undefined)).toBeNull()
    expect(chatErrorFromCode('quota')?.retryable).toBe(true)
    expect(chatErrorFromCode('config')?.retryable).toBe(false)
    expect(chatErrorFromStatus(400).retryable).toBe(false)
    expect(chatErrorFromStatus(429).kind).toBe('quota')
    const messages = new Set(
      [429, 400, 500, undefined].map(s => chatErrorFromStatus(s).message)
    )
    expect(messages.size).toBe(4)
  })
})
