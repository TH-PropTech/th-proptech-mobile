import {
  displayOrNotUpdated,
  getRentalApplicationStatusLabel,
} from '@/features/contracts/lib/contract-labels'
import type { MobileRentalApplication } from '@/features/rental-application/api/rental-application-api'

export type JourneyStepState = 'done' | 'active' | 'upcoming' | 'blocked'

export interface JourneyStepView {
  key: 'applied' | 'review' | 'contract'
  label: string
  state: JourneyStepState
}

export interface RentalJourneyView {
  id: string
  name: string
  statusLabel: string
  percent: number
  steps: JourneyStepView[]
  contractId: string | null
}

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

/** Hành trình thuê dựng từ hồ sơ thuê thật: gửi đơn, chủ nhà duyệt, hợp đồng. */
export function buildRentalJourneys(
  applications: readonly MobileRentalApplication[],
  titles: Readonly<Record<string, string | null>>,
  contractsById?: Readonly<
    Record<
      string,
      {
        status: string
        signedByTenant?: boolean
        signedByLandlord?: boolean
      }
    >
  >
): RentalJourneyView[] {
  return applications.map(app => {
    const contractId = app.contractId?.trim() || null
    const accepted = app.status === 'accepted'
    const rejected = app.status === 'rejected'
    const reviewState: JourneyStepState = accepted
      ? 'done'
      : rejected
        ? 'blocked'
        : 'active'
    const contractState: JourneyStepState = contractId ? 'active' : 'upcoming'
    const steps: JourneyStepView[] = [
      { key: 'applied', label: 'Đã gửi yêu cầu thuê', state: 'done' },
      {
        key: 'review',
        label: rejected ? 'Chủ nhà đã từ chối' : 'Chủ nhà duyệt yêu cầu',
        state: reviewState,
      },
      { key: 'contract', label: 'Hợp đồng thuê', state: contractState },
    ]

    let percent: number
    const matchedContract =
      contractId && contractsById ? contractsById[contractId] : null
    if (matchedContract) {
      percent = computeContractProgressPercent(progressFlags(matchedContract))
    } else {
      const doneCount = steps.filter(step => step.state === 'done').length
      percent = Math.round((doneCount / steps.length) * 100)
    }

    return {
      id: app._id,
      name: displayOrNotUpdated(titles[app.apartmentId]),
      statusLabel: getRentalApplicationStatusLabel(app.status),
      percent,
      steps,
      contractId,
    }
  })
}
