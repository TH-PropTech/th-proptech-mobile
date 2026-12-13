import { Text, View } from 'react-native'
import { FreshnessCard } from '@/features/listing-freshness/components/FreshnessCard'
import type { PropertyDetail } from '@/domain/types'

interface PropertyP1FeaturesProps {
  property: PropertyDetail
  authenticated: boolean
}

export function PropertyP1Features({
  property,
  authenticated,
}: PropertyP1FeaturesProps): React.ReactElement {
  return (
    <View className="gap-6">
      <FreshnessCard apartmentId={property.id} />
      {!authenticated ? (
        <Text className="text-xs text-muted">Đăng nhập để đăng ký thuê.</Text>
      ) : null}
    </View>
  )
}
