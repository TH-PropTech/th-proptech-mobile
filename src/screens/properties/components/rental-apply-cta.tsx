import { useState } from 'react'
import { Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Button } from '@/shared/ui/button'
import { RentalApplicationSheet } from '@/features/rental-application/components/RentalApplicationSheet'
import { getAvailabilityBadge } from '@/features/properties/availability-badge'
import type { PropertyDetail, UserProfile } from '@/domain/types'
import { themeColors } from '@/shared/config/theme'
import { isListingOwner } from './is-listing-owner'

export function canApplyForRental(
  property: PropertyDetail | undefined | null,
  authenticated: boolean,
  user: UserProfile | undefined | null
): boolean {
  if (!property || !authenticated || !user) return false
  const viewerRoles = user.roles ?? (user.userType ? [user.userType] : [])
  const isOwner = isListingOwner(property, user)
  return viewerRoles.includes('tenant') && !isOwner
}

export interface RentalApplyCtaProps {
  property: PropertyDetail
  authenticated: boolean
  user: UserProfile
}

export function RentalApplyCta({
  property,
  authenticated,
  user,
}: RentalApplyCtaProps): React.ReactElement | null {
  const [showRentalApplication, setShowRentalApplication] = useState(false)
  const canApply = canApplyForRental(property, authenticated, user)

  if (!canApply) return null

  const availability = getAvailabilityBadge(property)
  const isAllowed = availability.isApplicationAllowed

  return (
    <>
      <Button
        className="flex-1 min-h-11"
        variant={isAllowed ? 'primary' : 'secondary'}
        disabled={!isAllowed}
        onPress={() => setShowRentalApplication(true)}
        accessibilityLabel={isAllowed ? 'Đăng ký thuê' : 'Chưa nhận hồ sơ'}
      >
        <View className="flex-row items-center justify-center gap-1.5">
          <Ionicons
            name="document-text-outline"
            size={16}
            color={isAllowed ? '#FFFDF9' : themeColors.muted}
          />
          <Text
            className={
              isAllowed
                ? 'text-white font-semibold text-xs'
                : 'text-muted font-semibold text-xs'
            }
          >
            {isAllowed ? 'Đăng ký thuê' : 'Chưa nhận hồ sơ'}
          </Text>
        </View>
      </Button>

      <RentalApplicationSheet
        visible={showRentalApplication}
        apartmentId={property.id}
        onClose={() => setShowRentalApplication(false)}
      />
    </>
  )
}
