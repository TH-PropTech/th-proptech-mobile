import type {
  MobileContract,
  MobileContractSettlement,
  MobileContractStatus,
} from '../api/contracts-api'

export type ContractViewerRole = 'tenant' | 'landlord'

/** Vai trò của người xem trong chính hợp đồng này; không suy từ `user.roles`. */
export function resolveContractViewerRole(
  contract: Pick<MobileContract, 'tenantId' | 'landlordId'> | null,
  userId: string | null | undefined
): ContractViewerRole | null {
  if (!contract || !userId) return null
  if (contract.tenantId === userId) return 'tenant'
  if (contract.landlordId === userId) return 'landlord'
  return null
}

const MOVE_OUT_STATUSES: readonly MobileContractStatus[] = [
  'active',
  'terminated',
]

/** Chủ nhà ghi biên bản trả nhà khi hợp đồng còn hiệu lực/đã chấm dứt và đã nhận nhà xong. */
export function canRecordMoveOut(
  role: ContractViewerRole | null,
  status: MobileContractStatus | undefined,
  settlement: MobileContractSettlement | null | undefined
): boolean {
  return (
    role === 'landlord' &&
    status !== undefined &&
    MOVE_OUT_STATUSES.includes(status) &&
    Boolean(settlement?.handover?.completedAt)
  )
}

/**
 * Hợp đồng chấm dứt khi khách chưa nhận nhà: có bản ghi nhận nhà nhưng chưa có biên bản
 * bàn giao. Không có gì để trả nên bỏ biên bản trả nhà, chủ nhà lập bảng khấu trừ cọc ngay.
 * Khớp `isTerminatedBeforeMoveIn` ở backend; nguồn: khoản 2 Điều 328 Bộ luật Dân sự 2015.
 */
export function skipsMoveOutHandover(
  status: MobileContractStatus | undefined,
  settlement: MobileContractSettlement | null | undefined
): boolean {
  return status === 'terminated' && Boolean(settlement) && !settlement?.handover
}
