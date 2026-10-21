/**
 * The small markdown subset the assistant writes, parsed into plain data the screen renders as
 * <Text> spans: **bold**, *italic*, `code`, [text](https://…), bare http(s) links, "- " / "1. " lists and
 * "#" headings. Nothing here produces markup, and links are limited to http(s).
 */

export type InlineNode =
  | { kind: 'text'; text: string }
  | { kind: 'bold'; text: string }
  | { kind: 'italic'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'link'; text: string; url: string }

export type Block =
  | { kind: 'paragraph'; lines: InlineNode[][] }
  | { kind: 'heading'; inline: InlineNode[] }
  | { kind: 'list'; ordered: boolean; items: InlineNode[][] }

const INLINE_RE =
  /(\*\*[^*\n]+\*\*|`[^`\n]+`|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<)]+|\*[^*\s][^*\n]*\*)/g

export function parseInline(text: string): InlineNode[] {
  const nodes: InlineNode[] = []
  let last = 0
  for (const match of text.matchAll(INLINE_RE)) {
    const token = match[0]
    const start = match.index ?? 0
    if (start > last)
      nodes.push({ kind: 'text', text: text.slice(last, start) })
    if (token.startsWith('**')) {
      nodes.push({ kind: 'bold', text: token.slice(2, -2) })
    } else if (token.startsWith('`')) {
      nodes.push({ kind: 'code', text: token.slice(1, -1) })
    } else if (token.startsWith('[')) {
      const split = token.indexOf('](')
      nodes.push({
        kind: 'link',
        text: token.slice(1, split),
        url: token.slice(split + 2, -1),
      })
    } else if (token.startsWith('http')) {
      nodes.push({ kind: 'link', text: token, url: token })
    } else {
      nodes.push({ kind: 'italic', text: token.slice(1, -1) })
    }
    last = start + token.length
  }
  if (last < text.length) nodes.push({ kind: 'text', text: text.slice(last) })
  return nodes
}

const BULLET_RE = /^\s*[-*•]\s+(.*)$/
const ORDERED_RE = /^\s*\d+[.)]\s+(.*)$/
const HEADING_RE = /^\s*#{1,4}\s+(.*)$/

export function parseChatMarkdown(text: string): Block[] {
  const blocks: Block[] = []
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  let paragraph: InlineNode[][] = []
  const flush = (): void => {
    if (paragraph.length > 0) {
      blocks.push({ kind: 'paragraph', lines: paragraph })
      paragraph = []
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? ''
    if (line.trim() === '') {
      flush()
      continue
    }
    const heading = HEADING_RE.exec(line)
    if (heading) {
      flush()
      blocks.push({ kind: 'heading', inline: parseInline(heading[1] ?? '') })
      continue
    }
    const bullet = BULLET_RE.exec(line)
    const ordered = ORDERED_RE.exec(line)
    if (bullet || ordered) {
      flush()
      const isOrdered = !bullet
      const items: InlineNode[][] = []
      while (i < lines.length) {
        const m = (isOrdered ? ORDERED_RE : BULLET_RE).exec(lines[i] ?? '')
        if (!m) break
        items.push(parseInline(m[1] ?? ''))
        i++
      }
      i--
      blocks.push({ kind: 'list', ordered: isOrdered, items })
      continue
    }
    paragraph.push(parseInline(line))
  }
  flush()
  return blocks
}
