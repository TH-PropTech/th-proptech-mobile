import type { PropertyDetail } from '@/domain/types'

export function getAvailabilityBadge(property: PropertyDetail): {
  label: string
  variant: 'success' | 'warning' | 'primary' | 'muted'
} {
  switch (property.rentalAvailabilityStatus) {
    case 'reserved':
      return {
        label: property.rentalAvailabilityLabel ?? 'Có người giữ chỗ',
        variant: 'warning',
      }
    case 'deposit-paid':
      return {
        label: property.rentalAvailabilityLabel ?? 'Đã đặt cọc',
        variant: 'primary',
      }
    case 'rented':
      return {
        label: property.rentalAvailabilityLabel ?? 'Đang cho thuê',
        variant: 'muted',
      }
    default:
      return {
        label: property.rentalAvailabilityLabel ?? 'Đang trống',
        variant: 'success',
      }
  }
}
