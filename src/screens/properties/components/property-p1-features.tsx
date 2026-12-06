import { useMemo } from 'react'
import { Text, View } from 'react-native'
import { FreshnessCard } from '@/features/listing-freshness/components/FreshnessCard'
import { ListingQualitySection } from '@/features/listing-quality/components/ListingQualitySection'
import type { PropertyDetail, UserProfile } from '@/domain/types'
import { isListingOwner } from './is-listing-owner'

interface PropertyP1FeaturesProps {
  property: PropertyDetail
  authenticated: boolean
  user: UserProfile
}

export function PropertyP1Features({
  property,
  authenticated,
  user,
}: PropertyP1FeaturesProps): React.ReactElement {
  const viewerRoles = useMemo(() => user.roles ?? [], [user.roles])
  const isOwner = isListingOwner(property, user)

  return (
    <View className="gap-6">
      <FreshnessCard apartmentId={property.id} />
      <ListingQualitySection
        apartmentId={property.id}
        enabled={Boolean(
          authenticated && viewerRoles.includes('landlord') && isOwner
        )}
      />
      {!authenticated ? (
        <Text className="text-xs text-muted">
          Đăng nhập để ghi chú hoặc đăng ký thuê.
        </Text>
      ) : null}
    </View>
  )
}
