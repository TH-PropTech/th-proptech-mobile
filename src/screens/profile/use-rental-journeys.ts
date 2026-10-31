import { useCallback, useEffect, useState } from 'react'
import {
  getApartmentTitleMobile,
  getRentalApplicationsMobile,
} from '@/features/rental-application/api/rental-application-api'
import { buildRentalJourneys, type RentalJourneyView } from './rental-journey'

export interface RentalJourneysState {
  journeys: RentalJourneyView[]
  loading: boolean
  error: string | null
  reload: () => Promise<void>
}

/** Tải hồ sơ thuê thật của khách thuê kèm tên căn hộ để dựng hành trình. */
export function useRentalJourneys(enabled: boolean): RentalJourneysState {
  const [journeys, setJourneys] = useState<RentalJourneyView[]>([])
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async (): Promise<void> => {
    if (!enabled) return
    setLoading(true)
    setError(null)
    try {
      const applications = await getRentalApplicationsMobile('tenant')
      const ids = [...new Set(applications.map(item => item.apartmentId))]
      const entries = await Promise.all(
        ids.map(async id => [id, await getApartmentTitleMobile(id)] as const)
      )
      setJourneys(
        buildRentalJourneys(applications, Object.fromEntries(entries))
      )
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : 'Không tải được hồ sơ thuê.'
      )
    } finally {
      setLoading(false)
    }
  }, [enabled])

  useEffect(() => {
    void reload()
  }, [reload])

  return { journeys, loading, error, reload }
}
