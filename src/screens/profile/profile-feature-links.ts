import type { ComponentProps } from 'react'
import type { Ionicons } from '@expo/vector-icons'

export interface ProfileFeatureLink {
  label: string
  description: string
  icon: ComponentProps<typeof Ionicons>['name']
  href: `/profile/${string}` | `/properties/${string}`
}

export const PROFILE_FEATURE_LINKS: ProfileFeatureLink[] = [
  {
    label: 'Căn hộ đã lưu',
    description: 'Danh sách và so sánh căn hộ',
    icon: 'heart-outline',
    href: '/properties/favorites',
  },
  {
    label: 'Tìm kiếm đã lưu',
    description: 'Quản lý bộ lọc đã lưu',
    icon: 'bookmark-outline',
    href: '/profile/saved-searches',
  },
  {
    label: 'Nhu cầu thuê nhà',
    description: 'Ngân sách, khu vực để nhận gợi ý',
    icon: 'home-outline',
    href: '/profile/rental-needs',
  },
]
