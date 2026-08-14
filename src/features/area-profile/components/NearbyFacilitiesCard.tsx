import { Ionicons } from '@expo/vector-icons'
import { Text, View } from 'react-native'
import { themeColors } from '@/shared/config/theme'
import type { MobileAreaProfile } from '../api/area-profile-api'
const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  school: 'school-outline',
  hospital: 'medical-outline',
  market: 'cart-outline',
  bus_stop: 'bus-outline',
  park: 'leaf-outline',
  gym: 'barbell-outline',
  bank: 'business-outline',
  police: 'shield-outline',
  post_office: 'mail-outline',
  supermarket: 'storefront-outline',
}
export function NearbyFacilitiesCard({
  profile,
}: {
  profile: MobileAreaProfile
}): React.ReactElement {
  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
      <Text className="font-display text-base font-bold text-fg">
        Khu vực xung quanh
      </Text>
      <Text className="text-sm leading-5 text-muted">{profile.overview}</Text>
      {profile.facilities.map(facility => (
        <View
          key={`${facility.type}-${facility.name}`}
          className="flex-row items-center gap-2"
        >
          <Ionicons
            name={ICONS[facility.type] ?? 'location-outline'}
            size={16}
            color={themeColors.primary}
          />
          <Text className="flex-1 text-xs text-fg">{facility.name}</Text>
          <Text className="text-xs text-muted">
            {facility.distanceMeters} m
          </Text>
        </View>
      ))}
      <Text className="border-t border-border pt-3 text-[11px] text-muted">
        Nguồn: {profile.source}. {profile.disclaimer}
      </Text>
      <Text className="text-[11px] text-muted">
        Cập nhật: {new Date(profile.lastSurveyedAt).toLocaleDateString('vi-VN')}
      </Text>
    </View>
  )
}
