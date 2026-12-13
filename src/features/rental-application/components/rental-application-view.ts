import {
  displayOrNotUpdated,
  getRentalApplicationStatusLabel,
} from '@/features/contracts/lib/contract-labels'
import type { MobileRentalApplication } from '../api/rental-application-api'

export interface RentalApplicationCardView {
  name: string
  statusLabel: string
  summary: string
}

/** Chuẩn bị chữ hiển thị cho thẻ đơn thuê: không để lộ id căn hộ hay mã trạng thái thô. */
export function describeRentalApplication(
  item: MobileRentalApplication,
  titles: Readonly<Record<string, string | null>>
): RentalApplicationCardView {
  const duration = item.packageSnapshot?.durationMonths
  const moveIn = new Date(item.moveInDate)
  const moveInText = Number.isNaN(moveIn.getTime())
    ? 'Chưa cập nhật'
    : moveIn.toLocaleDateString('vi-VN')
  return {
    name: displayOrNotUpdated(item.apartmentTitle ?? titles[item.apartmentId]),
    statusLabel: getRentalApplicationStatusLabel(item.status),
    summary: `${item.occupants} người · ${
      duration ? `${duration} tháng` : 'Chưa cập nhật'
    } · Chuyển vào ${moveInText}`,
  }
}
