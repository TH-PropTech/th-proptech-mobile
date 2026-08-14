import { useEffect, useState } from 'react'
import { ActivityIndicator, Text } from 'react-native'
import { themeColors } from '@/shared/config/theme'
import {
  getAreaProfileForApartmentMobile,
  type MobileAreaProfile,
} from '../api/area-profile-api'
import { NearbyFacilitiesCard } from './NearbyFacilitiesCard'

export function AreaProfileSection({
  apartmentId,
}: {
  apartmentId: string
}): React.ReactElement {
  const [profile, setProfile] = useState<MobileAreaProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(false)
    void getAreaProfileForApartmentMobile(apartmentId)
      .then(data => {
        if (active) setProfile(data)
      })
      .catch(() => {
        if (active) setError(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [apartmentId])

  if (loading) return <ActivityIndicator color={themeColors.primary} />
  if (error) {
    return (
      <Text className="text-xs text-danger">Không tải được hồ sơ khu vực.</Text>
    )
  }
  if (!profile) {
    return <Text className="text-xs text-muted">Chưa có hồ sơ khu vực.</Text>
  }
  return <NearbyFacilitiesCard profile={profile} />
}
