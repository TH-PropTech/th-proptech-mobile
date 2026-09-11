import { useLocalSearchParams } from 'expo-router'
import { ApartmentFloorplanScreen } from '@/screens/properties/apartment-floorplan-screen'

export default function ApartmentFloorplanRoute(): React.ReactElement {
  const params = useLocalSearchParams<{ id?: string }>()
  return (
    <ApartmentFloorplanScreen
      id={typeof params.id === 'string' ? params.id : ''}
    />
  )
}
