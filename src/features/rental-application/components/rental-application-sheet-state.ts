import type { MobileRentalApplicationContext } from '../api/rental-application-api'

export function getRentalApplicationSheetMode(
  context: Pick<MobileRentalApplicationContext, 'enabled' | 'eligible'> | null,
  selectablePackageCount: number
): 'ready' | 'blocked' {
  return context?.enabled && context.eligible && selectablePackageCount > 0
    ? 'ready'
    : 'blocked'
}
