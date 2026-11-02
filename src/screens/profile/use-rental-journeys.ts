import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getRentalApplicationsMobile,
  resolveApartmentTitles,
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
  const loadToken = useRef(0)

  const reload = useCallback(async (): Promise<void> => {
    if (!enabled) return
    const token = ++loadToken.current
    setLoading(true)
    setError(null)
    try {
      const applications = await getRentalApplicationsMobile('tenant')
      if (token !== loadToken.current) return
      const ids = [...new Set(applications.map(item => item.apartmentId))]
      // Hồ sơ hiện ngay; tên căn hộ điền dần khi từng request về.
      const titlesLoaded = resolveApartmentTitles(ids, titles => {
        if (token === loadToken.current) {
          setJourneys(buildRentalJourneys(applications, titles))
        }
      })
      setLoading(false)
      await titlesLoaded
    } catch (cause: unknown) {
      if (token !== loadToken.current) return
      setError(
        cause instanceof Error ? cause.message : 'Không tải được hồ sơ thuê.'
      )
      setLoading(false)
    }
  }, [enabled])

  useEffect(() => {
    void reload()
  }, [reload])

  return { journeys, loading, error, reload }
}
