import type { PropertySummary } from '@/domain/types'

export function getAvailabilityBadge(
  property: Pick<
    PropertySummary,
    'rentalAvailabilityStatus' | 'rentalAvailabilityLabel'
  >
): {
  label: string
  variant: 'success' | 'warning' | 'primary' | 'muted'
  isApplicationAllowed: boolean
} {
  switch (property.rentalAvailabilityStatus) {
    case 'reserved':
      return {
        label: property.rentalAvailabilityLabel ?? 'Có người giữ chỗ',
        variant: 'warning',
        isApplicationAllowed: false,
      }
    case 'deposit-paid':
      return {
        label: property.rentalAvailabilityLabel ?? 'Đã đặt cọc',
        variant: 'primary',
        isApplicationAllowed: false,
      }
    case 'rented':
      return {
        label: property.rentalAvailabilityLabel ?? 'Đang cho thuê',
        variant: 'muted',
        isApplicationAllowed: false,
      }
    default:
      return {
        label: property.rentalAvailabilityLabel ?? 'Đang trống',
        variant: 'success',
        isApplicationAllowed: true,
      }
  }
}
