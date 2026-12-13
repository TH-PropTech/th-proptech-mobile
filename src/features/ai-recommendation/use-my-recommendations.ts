import { useCallback, useMemo, useRef, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { mobileRepository } from '@/data/repository'
import type { PersonalRecommendations } from '@/domain/types'

export interface UseMyRecommendationsReturn {
  /** `null` khi chưa đăng nhập, đang tải lần đầu hoặc lỗi. */
  recommendations: PersonalRecommendations | null
  isLoading: boolean
  refetch: () => Promise<void>
}

/**
 * Gợi ý theo nhu cầu thuê đã lưu. Tải lại mỗi khi màn hình được focus để
 * phản ánh nhu cầu vừa sửa; lỗi được bỏ qua im lặng.
 */
export function useMyRecommendations(
  enabled: boolean,
  limit = 6
): UseMyRecommendationsReturn {
  const [recommendations, setRecommendations] =
    useState<PersonalRecommendations | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const requestIdRef = useRef(0)

  const refetch = useCallback(async (): Promise<void> => {
    const requestId = ++requestIdRef.current
    if (!enabled) {
      setRecommendations(null)
      setIsLoading(false)
      return
    }
    setIsLoading(true)
    try {
      const data = await mobileRepository.getMyRecommendations(limit)
      if (requestId === requestIdRef.current) setRecommendations(data)
    } catch {
      if (requestId === requestIdRef.current) setRecommendations(null)
    } finally {
      if (requestId === requestIdRef.current) setIsLoading(false)
    }
  }, [enabled, limit])

  useFocusEffect(
    useCallback(() => {
      void refetch()
    }, [refetch])
  )

  return { recommendations, isLoading, refetch }
}

/** Số căn tối đa được gắn badge "Phù hợp với bạn" trong danh sách. */
const MATCH_BADGE_LIMIT = 12

/** Tập id căn hộ nằm trong gợi ý; rỗng khi chưa đăng nhập, chưa lưu nhu cầu hoặc lỗi. */
export function useMatchedApartmentIds(enabled: boolean): ReadonlySet<string> {
  const { recommendations } = useMyRecommendations(enabled, MATCH_BADGE_LIMIT)
  return useMemo(
    () => new Set(recommendations?.items.map(item => item.id) ?? []),
    [recommendations]
  )
}
