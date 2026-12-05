import { useLocalSearchParams } from 'expo-router'
import { ChatScreen } from '@/screens/messages/chat-screen'

export default function ChatRoute(): React.ReactElement {
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>()
  return <ChatScreen conversationId={id ?? ''} title={title} />
}
