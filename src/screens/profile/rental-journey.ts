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

/** Hành trình thuê dựng từ hồ sơ thuê thật: gửi đơn, chủ nhà duyệt, hợp đồng. */
export function buildRentalJourneys(
  applications: readonly MobileRentalApplication[],
  titles: Readonly<Record<string, string | null>>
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
    const doneCount = steps.filter(step => step.state === 'done').length
    return {
      id: app._id,
      name: displayOrNotUpdated(titles[app.apartmentId]),
      statusLabel: getRentalApplicationStatusLabel(app.status),
      percent: Math.round((doneCount / steps.length) * 100),
      steps,
      contractId,
    }
  })
}
