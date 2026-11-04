import { useCallback } from 'react'
import { useApp } from '@/hooks/use-app'
import { getMyKyc } from '@/screens/profile/api/kyc-api'

/**
 * The KYC status in the signed-in profile is only set at login, so a review done by staff
 * later is invisible until this reads it again from the server.
 */
export function useSyncKycStatus(): () => Promise<void> {
  const { updateUser } = useApp()

  return useCallback(async (): Promise<void> => {
    const record = await getMyKyc()
    if (!record) return
    // A rejected record lets the user submit again, so it counts as not started.
    updateUser?.({
      kycStatus: record.status === 'rejected' ? 'not-started' : record.status,
    })
  }, [updateUser])
}
