import { describe, expect, it } from 'vitest'
import {
  parseChatMarkdown,
  parseInline,
  type Block,
  type InlineNode,
} from './chat-markdown'
import { chatErrorFromCode, chatErrorFromStatus } from './chat-errors'

type ListBlock = Extract<Block, { kind: 'list' }>

function plain(nodes: InlineNode[]): string {
  return nodes
    .map(n =>
      n.kind === 'bold' || n.kind === 'italic' ? plain(n.children) : n.text
    )
    .join('')
}

function asList(block: Block | undefined): ListBlock {
  if (block?.kind !== 'list')
    throw new Error(`expected list, got ${block?.kind}`)
  return block
}

describe('parseInline', () => {
  it('splits bold, italic, code and links', () => {
    expect(
      parseInline(
        '**Cọc** là *thỏa thuận* `HĐ` xem [DVC](https://dichvucong.gov.vn)'
      )
    ).toEqual([
      { kind: 'bold', children: [{ kind: 'text', text: 'Cọc' }] },
      { kind: 'text', text: ' là ' },
      { kind: 'italic', children: [{ kind: 'text', text: 'thỏa thuận' }] },
      { kind: 'text', text: ' ' },
      { kind: 'code', text: 'HĐ' },
      { kind: 'text', text: ' xem ' },
      { kind: 'link', text: 'DVC', url: 'https://dichvucong.gov.vn' },
    ])
  })

  it('never makes a link from a non-http(s) address and keeps plain asterisks', () => {
    const nodes = parseInline('[xấu](javascript:alert(1)) và 5 * 3 = 15')
    expect(nodes.some(n => n.kind === 'link')).toBe(false)
    expect(plain(nodes)).toBe('[xấu](javascript:alert(1)) và 5 * 3 = 15')
  })

  it('keeps trailing punctuation out of a bare link', () => {
    expect(parseInline('Xem https://dichvucong.gov.vn.')).toEqual([
      { kind: 'text', text: 'Xem ' },
      {
        kind: 'link',
        text: 'https://dichvucong.gov.vn',
        url: 'https://dichvucong.gov.vn',
      },
      { kind: 'text', text: '.' },
    ])
    const nodes = parseInline('(https://a.vn/x?y=1), rồi!')
    expect(nodes[1]).toEqual({
      kind: 'link',
      text: 'https://a.vn/x?y=1',
      url: 'https://a.vn/x?y=1',
    })
    expect(plain(nodes)).toBe('(https://a.vn/x?y=1), rồi!')
  })

  it('parses links and code inside bold', () => {
    expect(parseInline('**Xem [DVC](https://a.vn) và `HĐ`**')).toEqual([
      {
        kind: 'bold',
        children: [
          { kind: 'text', text: 'Xem ' },
          { kind: 'link', text: 'DVC', url: 'https://a.vn' },
          { kind: 'text', text: ' và ' },
          { kind: 'code', text: 'HĐ' },
        ],
      },
    ])
  })

  it('turns backslash escapes into literal characters without formatting', () => {
    expect(
      parseInline('\\*không nghiêng\\* và a\\_b \\# \\| \\- \\\\')
    ).toEqual([{ kind: 'text', text: '*không nghiêng* và a_b # | - \\' }])
  })

  it('returns no nodes for an empty string', () => {
    expect(parseInline('')).toEqual([])
  })
})

describe('parseChatMarkdown', () => {
  it('returns no blocks for an empty string', () => {
    expect(parseChatMarkdown('')).toEqual([])
  })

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
    expect(
      blocks.filter(b => b.kind === 'list').map(l => asList(l).ordered)
    ).toEqual([false, true])
  })

  it('keeps the reported sample as one numbered list with nested bullets, hr, link and table', () => {
    const blocks = parseChatMarkdown(
      '1. **Tìm kiếm**\n   - Lọc căn hộ\n   - Xem ảnh\n2. **Đặt lịch**\n   - Onsite\n\n3. **Nộp hồ sơ**\n\n---\nXem https://dichvucong.gov.vn.\n\n| Loại | Mức |\n| --- | --- |\n| Cọc | 1 tháng |'
    )
    expect(blocks.map(b => b.kind)).toEqual([
      'list',
      'hr',
      'paragraph',
      'table',
    ])
    const list = asList(blocks[0])
    expect(list.ordered).toBe(true)
    expect(list.start).toBe(1)
    expect(list.items.map(i => plain(i.inline))).toEqual([
      'Tìm kiếm',
      'Đặt lịch',
      'Nộp hồ sơ',
    ])
    expect(list.items.map(i => i.children.length)).toEqual([1, 1, 0])
    expect(
      asList(list.items[0]?.children[0]).items.map(i => plain(i.inline))
    ).toEqual(['Lọc căn hộ', 'Xem ảnh'])
    const paragraph = blocks[2]
    expect(
      paragraph?.kind === 'paragraph' ? paragraph.lines[0]?.[1] : null
    ).toEqual({
      kind: 'link',
      text: 'https://dichvucong.gov.vn',
      url: 'https://dichvucong.gov.vn',
    })
    const table = blocks[3]
    if (table?.kind !== 'table') throw new Error('expected table')
    expect(table.headers.map(plain)).toEqual(['Loại', 'Mức'])
    expect(table.rows.map(r => r.map(plain))).toEqual([['Cọc', '1 tháng']])
  })

  it('parses the "Quy trình thuê phòng" answer as 5 steps with 2 sub-bullets each', () => {
    const steps = ['Tìm', 'Xem', 'Nộp', 'Ký', 'Nhận']
    const text = [
      'Quy trình thuê phòng gồm 5 bước:',
      '',
      ...steps.flatMap((s, n) => [
        `${n + 1}. **${s}**`,
        `   - ${s} ý 1`,
        `   - ${s} ý 2`,
      ]),
    ].join('\n')
    const blocks = parseChatMarkdown(text)
    expect(blocks.map(b => b.kind)).toEqual(['paragraph', 'list'])
    const list = asList(blocks[1])
    expect(list.start).toBe(1)
    expect(list.items).toHaveLength(5)
    list.items.forEach((item, n) => {
      expect(plain(item.inline)).toBe(steps[n])
      expect(item.children).toHaveLength(1)
      const sub = asList(item.children[0])
      expect(sub.ordered).toBe(false)
      expect(sub.items.map(i => plain(i.inline))).toEqual([
        `${steps[n]} ý 1`,
        `${steps[n]} ý 2`,
      ])
    })
  })

  it('keeps the first number of a list that starts at 3', () => {
    const list = asList(parseChatMarkdown('3. ba\n4. bốn')[0])
    expect(list.start).toBe(3)
    expect(list.items).toHaveLength(2)
  })

  it('does not split a list on blank lines between items', () => {
    const blocks = parseChatMarkdown('1. a\n\n2. b\n\n\n3. c\n\nhết')
    expect(blocks.map(b => b.kind)).toEqual(['list', 'paragraph'])
    expect(asList(blocks[0]).items).toHaveLength(3)
  })

  it('treats a 1-space indent as the same level', () => {
    const blocks = parseChatMarkdown('- a\n - b\n- c')
    expect(blocks).toHaveLength(1)
    const list = asList(blocks[0])
    expect(list.items.map(i => plain(i.inline))).toEqual(['a', 'b', 'c'])
    expect(list.items.every(i => i.children.length === 0)).toBe(true)
  })

  it('turns ---, *** and ___ lines into rules instead of text or bullets', () => {
    expect(parseChatMarkdown('a\n---\n* * *\n___\nb').map(b => b.kind)).toEqual(
      ['paragraph', 'hr', 'hr', 'hr', 'paragraph']
    )
  })

  it('leaves pipe lines as text when there is no separator row', () => {
    const blocks = parseChatMarkdown('| a | b |\n| c | d |')
    expect(blocks.map(b => b.kind)).toEqual(['paragraph'])
  })

  it('parses a table with alignment separators', () => {
    const blocks = parseChatMarkdown('a | b\n:--- | :---:\n1 | 2\n\nsau')
    expect(blocks.map(b => b.kind)).toEqual(['table', 'paragraph'])
  })

  it('parses quotes recursively', () => {
    const blocks = parseChatMarkdown('> **Lưu ý**\n> - một\n\nsau')
    expect(blocks.map(b => b.kind)).toEqual(['quote', 'paragraph'])
    const quote = blocks[0]
    if (quote?.kind !== 'quote') throw new Error('expected quote')
    expect(quote.blocks.map(b => b.kind)).toEqual(['paragraph', 'list'])
  })

  it('keeps fenced code verbatim', () => {
    const code = '  **không đậm**\n- không list\n# không tiêu đề'
    const blocks = parseChatMarkdown(`trước\n\`\`\`ts\n${code}\n\`\`\`\nsau`)
    expect(blocks).toEqual([
      { kind: 'paragraph', lines: [[{ kind: 'text', text: 'trước' }]] },
      { kind: 'code', text: code },
      { kind: 'paragraph', lines: [[{ kind: 'text', text: 'sau' }]] },
    ])
  })

  it('keeps an unsafe markdown link as plain text', () => {
    const blocks = parseChatMarkdown('[x](javascript:alert(1))')
    const p = blocks[0]
    if (p?.kind !== 'paragraph') throw new Error('expected paragraph')
    expect(p.lines[0]?.some(n => n.kind === 'link')).toBe(false)
    expect(plain(p.lines[0] ?? [])).toBe('[x](javascript:alert(1))')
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
