import { useLocalSearchParams } from 'expo-router'
import { DetailScreen } from '@/screens/properties/detail-screen'

export default function PropertyDetailRoute(): React.ReactElement {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <DetailScreen id={id ?? ''} />
}
