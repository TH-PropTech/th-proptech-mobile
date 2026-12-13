export interface ContractProgressFlags {
  depositPaid: boolean
  contractSigned: boolean
  firstMonthPaid: boolean
  handoverSigned: boolean
  leaseTerminated: boolean
}

/**
 * Trích xuất cờ tiến độ từ hợp đồng theo đúng quy tắc parity với web.
 */
export function progressFlags(
  contract?: {
    status: string
    signedByTenant?: boolean
    signedByLandlord?: boolean
  } | null
): ContractProgressFlags {
  const s = contract?.status
  const after = (list: string[]): boolean => !!s && list.includes(s)
  return {
    // Luồng ký trước, cọc sau: 'awaiting-signature' là chưa ký, chưa cọc.
    depositPaid: after(['deposit-paid', 'active', 'completed', 'terminated']),
    contractSigned:
      !!contract &&
      ((Boolean(contract.signedByTenant) &&
        Boolean(contract.signedByLandlord)) ||
        after(['active', 'completed', 'terminated'])),
    firstMonthPaid: after(['active', 'completed', 'terminated']),
    handoverSigned: after(['completed']),
    leaseTerminated: after(['terminated', 'completed']),
  }
}

/**
 * Tính phần trăm tiến độ hợp đồng (20%, 40%, 60%, 80%, 100%) khớp hoàn toàn với web.
 */
export function computeContractProgressPercent(
  flags: ContractProgressFlags
): number {
  if (flags.leaseTerminated || flags.handoverSigned) return 100
  if (flags.firstMonthPaid) return 80
  if (flags.contractSigned) return 60
  if (flags.depositPaid) return 40
  return 20
}
