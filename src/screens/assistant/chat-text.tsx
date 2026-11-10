import React from 'react'
import { Linking, ScrollView, Text, View } from 'react-native'
import { parseChatMarkdown, type Block, type InlineNode } from './chat-markdown'

const MONOSPACE = { fontFamily: 'monospace' } as const

function openLink(url: string): void {
  Linking.openURL(url).catch((error: unknown) => {
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      // eslint-disable-next-line no-console
      console.warn('[ChatText] could not open link', url, error)
    }
  })
}

function Inline({ nodes }: { nodes: InlineNode[] }): React.ReactElement {
  return (
    <>
      {nodes.map((node, i) => {
        switch (node.kind) {
          case 'bold':
            return (
              <Text key={i} style={{ fontWeight: '700' }}>
                <Inline nodes={node.children} />
              </Text>
            )
          case 'italic':
            return (
              <Text key={i} style={{ fontStyle: 'italic' }}>
                <Inline nodes={node.children} />
              </Text>
            )
          case 'code':
            return (
              <Text key={i} className="bg-surface-muted" style={MONOSPACE}>
                {node.text}
              </Text>
            )
          case 'link':
            return (
              <Text
                key={i}
                className="text-primary underline"
                onPress={() => openLink(node.url)}
              >
                {node.text}
              </Text>
            )
          default:
            return <Text key={i}>{node.text}</Text>
        }
      })}
    </>
  )
}

type ListBlock = Extract<Block, { kind: 'list' }>
type TableBlock = Extract<Block, { kind: 'table' }>

function ListView({
  block,
  className,
}: {
  block: ListBlock
  className: string
}): React.ReactElement {
  return (
    <View className="gap-0.5">
      {block.items.map((item, j) => (
        <View key={j} className="gap-0.5">
          <View className="flex-row">
            <Text className={className}>
              {block.ordered ? `${block.start + j}. ` : '• '}
            </Text>
            <Text className={`${className} flex-1`}>
              <Inline nodes={item.inline} />
            </Text>
          </View>
          {item.children.length > 0 ? (
            <View className="pl-4">
              <Blocks blocks={item.children} className={className} />
            </View>
          ) : null}
        </View>
      ))}
    </View>
  )
}

function TableRow({
  cells,
  className,
  isHeader,
}: {
  cells: InlineNode[][]
  className: string
  isHeader: boolean
}): React.ReactElement {
  return (
    <View className={`flex-row ${isHeader ? 'bg-surface-muted' : ''}`}>
      {cells.map((cell, k) => (
        <View
          key={k}
          className="w-36 border-b border-r border-border px-2 py-1"
        >
          <Text
            className={className}
            style={isHeader ? { fontWeight: '700' } : undefined}
          >
            <Inline nodes={cell} />
          </Text>
        </View>
      ))}
    </View>
  )
}

function TableView({
  block,
  className,
}: {
  block: TableBlock
  className: string
}): React.ReactElement {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View className="border-l border-t border-border">
        <TableRow cells={block.headers} className={className} isHeader />
        {block.rows.map((row, r) => (
          <TableRow
            key={r}
            cells={row}
            className={className}
            isHeader={false}
          />
        ))}
      </View>
    </ScrollView>
  )
}

function BlockView({
  block,
  className,
}: {
  block: Block
  className: string
}): React.ReactElement {
  switch (block.kind) {
    case 'heading':
      return (
        <Text className={className} style={{ fontWeight: '700' }}>
          <Inline nodes={block.inline} />
        </Text>
      )
    case 'list':
      return <ListView block={block} className={className} />
    case 'table':
      return <TableView block={block} className={className} />
    case 'hr':
      return <View className="my-1 h-px bg-border" />
    case 'quote':
      return (
        <View className="border-l-2 border-border-strong pl-2">
          {/* Swap the body colour for the muted token so the two never compete. */}
          <Blocks
            blocks={block.blocks}
            className={`${className.replace(/\btext-fg\b/, '')} text-muted`}
          />
        </View>
      )
    case 'code':
      return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="rounded bg-surface-muted px-2 py-1">
            <Text className="text-xs text-fg" style={MONOSPACE}>
              {block.text}
            </Text>
          </View>
        </ScrollView>
      )
    default:
      return (
        <Text className={className}>
          {block.lines.map((line, j) => (
            <React.Fragment key={j}>
              {j > 0 ? '\n' : null}
              <Inline nodes={line} />
            </React.Fragment>
          ))}
        </Text>
      )
  }
}

function Blocks({
  blocks,
  className,
}: {
  blocks: Block[]
  className: string
}): React.ReactElement {
  return (
    <View className="gap-1.5">
      {blocks.map((block, i) => (
        <BlockView key={i} block={block} className={className} />
      ))}
    </View>
  )
}

/** Assistant answer rendered from the markdown subset it writes (see chat-markdown.ts). */
export function ChatText({
  text,
  className,
}: {
  text: string
  className: string
}): React.ReactElement {
  return <Blocks blocks={parseChatMarkdown(text)} className={className} />
}
