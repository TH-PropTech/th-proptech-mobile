import { useLocalSearchParams } from 'expo-router'
import { ContractDetailScreen } from '@/screens/contracts/contract-detail-screen'

export default function ContractRoute(): React.ReactElement {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <ContractDetailScreen contractId={id ?? ''} />
}
