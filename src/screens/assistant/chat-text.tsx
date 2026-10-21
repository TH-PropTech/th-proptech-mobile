import React from 'react'
import { Linking, Text, View } from 'react-native'
import { parseChatMarkdown, type InlineNode } from './chat-markdown'

function Inline({ nodes }: { nodes: InlineNode[] }): React.ReactElement {
  return (
    <>
      {nodes.map((node, i) => {
        switch (node.kind) {
          case 'bold':
            return (
              <Text key={i} style={{ fontWeight: '700' }}>
                {node.text}
              </Text>
            )
          case 'italic':
            return (
              <Text key={i} style={{ fontStyle: 'italic' }}>
                {node.text}
              </Text>
            )
          case 'code':
            return (
              <Text
                key={i}
                style={{
                  fontFamily: 'monospace',
                  backgroundColor: '#00000010',
                }}
              >
                {node.text}
              </Text>
            )
          case 'link':
            return (
              <Text
                key={i}
                className="text-primary underline"
                onPress={() => {
                  Linking.openURL(node.url).catch(() => undefined)
                }}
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

/** Assistant answer rendered from the markdown subset it writes (see chat-markdown.ts). */
export function ChatText({
  text,
  className,
}: {
  text: string
  className: string
}): React.ReactElement {
  const blocks = parseChatMarkdown(text)
  return (
    <View className="gap-1.5">
      {blocks.map((block, i) => {
        if (block.kind === 'heading') {
          return (
            <Text key={i} className={className} style={{ fontWeight: '700' }}>
              <Inline nodes={block.inline} />
            </Text>
          )
        }
        if (block.kind === 'list') {
          return (
            <View key={i} className="gap-0.5">
              {block.items.map((item, j) => (
                <View key={j} className="flex-row">
                  <Text className={className}>
                    {block.ordered ? `${j + 1}. ` : '• '}
                  </Text>
                  <Text className={`${className} flex-1`}>
                    <Inline nodes={item} />
                  </Text>
                </View>
              ))}
            </View>
          )
        }
        return (
          <Text key={i} className={className}>
            {block.lines.map((line, j) => (
              <React.Fragment key={j}>
                {j > 0 ? '\n' : null}
                <Inline nodes={line} />
              </React.Fragment>
            ))}
          </Text>
        )
      })}
    </View>
  )
}
