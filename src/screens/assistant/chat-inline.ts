/**
 * Inline part of the assistant's markdown subset: **bold**, *italic*, `code`, [text](https://…), bare
 * http(s) links and backslash escapes. Bold/italic content is parsed again so links and code inside
 * them still work. Links are limited to http(s); anything else stays plain text.
 */

export type InlineNode =
  | { kind: 'text'; text: string }
  | { kind: 'bold'; children: InlineNode[] }
  | { kind: 'italic'; children: InlineNode[] }
  | { kind: 'code'; text: string }
  | { kind: 'link'; text: string; url: string }

const INLINE_RE =
  /(\\[*_`\\[\]#>|-]|\*\*[^*\n]+\*\*|`[^`\n]+`|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<)]+|\*[^*\s][^*\n]*\*)/g
const URL_TRAILING_PUNCT_RE = /[.,;:!?)]+$/

function pushText(nodes: InlineNode[], text: string): void {
  if (text === '') return
  const last = nodes[nodes.length - 1]
  if (last?.kind === 'text') {
    nodes[nodes.length - 1] = { kind: 'text', text: last.text + text }
  } else {
    nodes.push({ kind: 'text', text })
  }
}

function pushToken(nodes: InlineNode[], token: string): void {
  if (token.startsWith('\\')) {
    pushText(nodes, token.slice(1))
  } else if (token.startsWith('**')) {
    nodes.push({ kind: 'bold', children: parseInline(token.slice(2, -2)) })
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
    const trailing = URL_TRAILING_PUNCT_RE.exec(token)?.[0] ?? ''
    const url = token.slice(0, token.length - trailing.length)
    nodes.push({ kind: 'link', text: url, url })
    pushText(nodes, trailing)
  } else {
    nodes.push({ kind: 'italic', children: parseInline(token.slice(1, -1)) })
  }
}

export function parseInline(text: string): InlineNode[] {
  const nodes: InlineNode[] = []
  let last = 0
  for (const match of text.matchAll(INLINE_RE)) {
    const start = match.index ?? 0
    pushText(nodes, text.slice(last, start))
    pushToken(nodes, match[0])
    last = start + match[0].length
  }
  pushText(nodes, text.slice(last))
  return nodes
}
