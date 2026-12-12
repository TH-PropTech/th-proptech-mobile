import { useLocalSearchParams } from 'expo-router'
import { ChatScreen } from '@/screens/messages/chat-screen'

export default function ChatRoute(): React.ReactElement {
  const { id, title, apartmentId, apartmentTitle } = useLocalSearchParams<{
    id: string
    title?: string
    apartmentId?: string
    apartmentTitle?: string
  }>()
  return (
    <ChatScreen
      conversationId={id ?? ''}
      title={title}
      apartmentId={apartmentId}
      apartmentTitle={apartmentTitle}
    />
  )
}
