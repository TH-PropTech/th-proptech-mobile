import { Ionicons } from '@expo/vector-icons'
import { useMemo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { AreaProfileSection } from '@/features/area-profile/components/AreaProfileSection'
import { ConditionAnalysisSheet } from '@/features/condition-analysis/components/ConditionAnalysisSheet'
import { FreshnessCard } from '@/features/listing-freshness/components/FreshnessCard'
import { ListingQualitySection } from '@/features/listing-quality/components/ListingQualitySection'
import { LocationRiskCard } from '@/features/location-risk/components/LocationRiskCard'
import { PriceBenchmarkCard } from '@/features/price-benchmark/components/PriceBenchmarkCard'
import { RentalApplicationSheet } from '@/features/rental-application/components/RentalApplicationSheet'
import type { PropertyDetail, UserProfile } from '@/domain/types'
import { themeColors } from '@/shared/config/theme'
import { getAvailabilityBadge } from '../availability-badge'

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
  const [showConditionAnalysis, setShowConditionAnalysis] = useState(false)
  const [showRentalApplication, setShowRentalApplication] = useState(false)
  const viewerRoles = useMemo(
    () => user.roles ?? (user.role ? [user.role] : []),
    [user.role, user.roles]
  )
  const availability = getAvailabilityBadge(property)

  return (
    <View className="gap-6">
      <FreshnessCard apartmentId={property.id} />
      <AreaProfileSection apartmentId={property.id} />
      {property.district ? (
        <PriceBenchmarkCard
          criteria={{
            district: property.district,
            bedrooms: property.bedrooms,
            priceMonthly: property.priceMonthly * 1_000_000,
            area: property.area,
            furniture: property.furniture,
          }}
        />
      ) : (
        <Text className="text-xs text-muted">
          Chưa có quận/huyện để tính benchmark giá.
        </Text>
      )}
      <LocationRiskCard apartmentId={property.id} />
      <ListingQualitySection
        apartmentId={property.id}
        enabled={Boolean(
          authenticated &&
          viewerRoles.includes('landlord') &&
          user.id &&
          property.landlord?.id === user.id
        )}
      />
      {authenticated ? (
        <View className="gap-3">
          <FeatureButton
            icon="scan-outline"
            label="Phân tích tình trạng qua ảnh"
            onPress={() => setShowConditionAnalysis(true)}
          />
          {viewerRoles.includes('tenant') ? (
            <FeatureButton
              icon="document-attach-outline"
              label={
                availability.isApplicationAllowed
                  ? 'Đặt thuê căn hộ'
                  : `Không thể đặt thuê · ${availability.label}`
              }
              primary
              disabled={!availability.isApplicationAllowed}
              onPress={() => setShowRentalApplication(true)}
            />
          ) : null}
        </View>
      ) : (
        <Text className="text-xs text-muted">
          Đăng nhập để ghi chú, phân tích ảnh hoặc đăng ký thuê.
        </Text>
      )}
      <ConditionAnalysisSheet
        visible={showConditionAnalysis}
        apartmentId={property.id}
        onClose={() => setShowConditionAnalysis(false)}
      />
      <RentalApplicationSheet
        visible={showRentalApplication}
        apartmentId={property.id}
        onClose={() => setShowRentalApplication(false)}
      />
    </View>
  )
}

function FeatureButton({
  icon,
  label,
  primary = false,
  disabled = false,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name']
  label: string
  primary?: boolean
  disabled?: boolean
  onPress: () => void
}): React.ReactElement {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-12 flex-row items-center justify-center gap-2 rounded-xl px-3 ${
        primary ? 'bg-primary' : 'border border-border bg-surface-muted'
      } ${disabled ? 'opacity-50' : ''}`}
    >
      <Ionicons
        name={icon}
        size={17}
        color={primary ? themeColors.onPrimary : themeColors.primary}
      />
      <Text
        className={`text-xs font-bold ${primary ? 'text-on-primary' : 'text-fg'}`}
      >
        {label}
      </Text>
    </Pressable>
  )
}
