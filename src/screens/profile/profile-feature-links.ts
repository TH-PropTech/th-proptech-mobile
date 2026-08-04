import type { ComponentProps } from 'react'
import type { Ionicons } from '@expo/vector-icons'

export interface ProfileFeatureLink {
  label: string
  description: string
  icon: ComponentProps<typeof Ionicons>['name']
  href: `/profile/${string}`
}

export const PROFILE_FEATURE_LINKS: ProfileFeatureLink[] = [
  {
    label: 'Tìm kiếm và cảnh báo',
    description: 'Quản lý bộ lọc đã lưu',
    icon: 'bookmark-outline',
    href: '/profile/saved-searches',
  },
  {
    label: 'Chi phí sinh hoạt',
    description: 'Ước tính theo ngân sách',
    icon: 'calculator-outline',
    href: '/profile/living-cost',
  },
  {
    label: 'Báo cáo an toàn',
    description: 'Theo dõi kiểm duyệt',
    icon: 'shield-checkmark-outline',
    href: '/profile/safety-reports',
  },
  {
    label: 'Hỗ trợ và SLA',
    description: 'Gửi và theo dõi yêu cầu',
    icon: 'help-buoy-outline',
    href: '/profile/support-tickets',
  },
]
