export interface HandoverCardModel {
  revision: number
  completedAt?: string | null
  handoverHash?: string | null
  meterPhotos?: { electricity: string[]; water: string[] } | null
}

export function canRecordHandover(
  role: 'tenant' | 'landlord',
  enabled: boolean,
  handover: HandoverCardModel | null | undefined
): boolean {
  return role === 'landlord' && enabled && !handover?.completedAt
}

export function canConfirmHandover(
  role: 'tenant' | 'landlord',
  handover: HandoverCardModel | null | undefined
): boolean {
  return (
    role === 'tenant' &&
    Boolean(handover?.handoverHash) &&
    !handover?.completedAt
  )
}
