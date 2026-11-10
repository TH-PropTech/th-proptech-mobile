/**
 * The small markdown subset the assistant writes, parsed into plain data the screen renders as
 * <Text>/<View>: headings, paragraphs, nested "- " / "1. " lists (by indentation), tables with a
 * separator row, horizontal rules, "> " quotes and ``` code blocks. Inline syntax lives in
 * chat-inline.ts. Nothing here produces markup, and links are limited to http(s).
 */
import { parseInline, type InlineNode } from './chat-inline'

export { parseInline, type InlineNode }

export interface ListItem {
  inline: InlineNode[]
  children: Block[]
}

export type Block =
  | { kind: 'paragraph'; lines: InlineNode[][] }
  | { kind: 'heading'; inline: InlineNode[] }
  | { kind: 'list'; ordered: boolean; start: number; items: ListItem[] }
  | { kind: 'table'; headers: InlineNode[][]; rows: InlineNode[][][] }
  | { kind: 'hr' }
  | { kind: 'quote'; blocks: Block[] }
  | { kind: 'code'; text: string }

const ITEM_RE = /^([ \t]*)([-*•]|\d+[.)])\s+(.*)$/
const HEADING_RE = /^\s*#{1,4}\s+(.*)$/
const HR_RE = /^\s*([-*_])(\s*\1){2,}\s*$/
const QUOTE_RE = /^\s*>\s?(.*)$/
const FENCE_RE = /^\s*```/
const TABLE_SEPARATOR_RE = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/
/** A line indented this much deeper than its list marker belongs to that item. */
const CHILD_INDENT = 2

const isBlank = (line: string | undefined): boolean =>
  (line ?? '').trim() === ''

function indentOf(line: string): number {
  const lead = /^[ \t]*/.exec(line)?.[0] ?? ''
  return lead.replace(/\t/g, '    ').length
}

function dedent(lines: string[]): string {
  const indents = lines.filter(l => !isBlank(l)).map(indentOf)
  const cut = indents.length > 0 ? Math.min(...indents) : 0
  return lines.map(l => l.replace(/\t/g, '    ').slice(cut)).join('\n')
}

interface Parsed {
  block: Block
  next: number
}

interface ItemMatch {
  indent: number
  ordered: boolean
  number: number
  text: string
}

function matchItem(line: string | undefined): ItemMatch | null {
  if (line === undefined || HR_RE.test(line)) return null
  const m = ITEM_RE.exec(line)
  if (!m) return null
  const marker = m[2] ?? ''
  const ordered = /^\d/.test(marker)
  return {
    indent: indentOf(m[1] ?? ''),
    ordered,
    number: ordered ? Number.parseInt(marker, 10) : 1,
    text: m[3] ?? '',
  }
}

function parseList(lines: string[], from: number, first: ItemMatch): Parsed {
  const base = first.indent
  const isSibling = (line: string | undefined): boolean => {
    const m = matchItem(line)
    return (
      m !== null &&
      m.ordered === first.ordered &&
      m.indent < base + CHILD_INDENT
    )
  }
  const isChild = (line: string | undefined): boolean =>
    !isBlank(line) && indentOf(line ?? '') >= base + CHILD_INDENT
  const raw: { text: string; childLines: string[] }[] = []
  let i = from
  while (i < lines.length) {
    const line = lines[i] ?? ''
    const current = raw[raw.length - 1]
    if (isSibling(line)) {
      raw.push({ text: matchItem(line)?.text ?? '', childLines: [] })
    } else if (current && isChild(line)) {
      current.childLines.push(line)
    } else if (current && isBlank(line)) {
      const nextLine = lines.slice(i + 1).find(l => !isBlank(l))
      if (!isSibling(nextLine) && !isChild(nextLine)) break
      current.childLines.push(line)
    } else {
      break
    }
    i++
  }
  const items = raw.map(({ text, childLines }) => ({
    inline: parseInline(text),
    children:
      childLines.length > 0 ? parseChatMarkdown(dedent(childLines)) : [],
  }))
  return {
    block: { kind: 'list', ordered: first.ordered, start: first.number, items },
    next: i,
  }
}

function splitRow(line: string): InlineNode[][] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map(cell => parseInline(cell.trim()))
}

function parseTable(lines: string[], from: number): Parsed {
  const headers = splitRow(lines[from] ?? '')
  const rows: InlineNode[][][] = []
  let i = from + 2
  while (
    i < lines.length &&
    !isBlank(lines[i]) &&
    (lines[i] ?? '').includes('|')
  ) {
    rows.push(splitRow(lines[i] ?? ''))
    i++
  }
  return { block: { kind: 'table', headers, rows }, next: i }
}

function parseFence(lines: string[], from: number): Parsed {
  const body: string[] = []
  let i = from + 1
  while (i < lines.length && !FENCE_RE.test(lines[i] ?? '')) {
    body.push(lines[i] ?? '')
    i++
  }
  return { block: { kind: 'code', text: body.join('\n') }, next: i + 1 }
}

function parseQuote(lines: string[], from: number): Parsed {
  const body: string[] = []
  let i = from
  for (
    let m = QUOTE_RE.exec(lines[i] ?? '');
    m;
    m = QUOTE_RE.exec(lines[i] ?? '')
  ) {
    body.push(m[1] ?? '')
    i++
  }
  return {
    block: { kind: 'quote', blocks: parseChatMarkdown(body.join('\n')) },
    next: i,
  }
}

/** A block that starts at `lines[i]`, or null when the line is ordinary paragraph text. */
function parseBlockAt(lines: string[], i: number): Parsed | null {
  const line = lines[i] ?? ''
  if (FENCE_RE.test(line)) return parseFence(lines, i)
  if (HR_RE.test(line)) return { block: { kind: 'hr' }, next: i + 1 }
  const heading = HEADING_RE.exec(line)
  if (heading) {
    return {
      block: { kind: 'heading', inline: parseInline(heading[1] ?? '') },
      next: i + 1,
    }
  }
  if (QUOTE_RE.test(line)) return parseQuote(lines, i)
  if (line.includes('|') && TABLE_SEPARATOR_RE.test(lines[i + 1] ?? '')) {
    return parseTable(lines, i)
  }
  const item = matchItem(line)
  return item ? parseList(lines, i, item) : null
}

export function parseChatMarkdown(text: string): Block[] {
  const blocks: Block[] = []
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  let paragraph: InlineNode[][] = []
  const flush = (): void => {
    if (paragraph.length > 0)
      blocks.push({ kind: 'paragraph', lines: paragraph })
    paragraph = []
  }
  let i = 0
  while (i < lines.length) {
    const line = lines[i] ?? ''
    const parsed = isBlank(line) ? null : parseBlockAt(lines, i)
    if (isBlank(line) || parsed) flush()
    if (parsed) {
      blocks.push(parsed.block)
      i = parsed.next
      continue
    }
    if (!isBlank(line)) paragraph.push(parseInline(line.trim()))
    i++
  }
  flush()
  return blocks
}
