import { useState, useCallback, useRef } from 'react'
import { mobileRepository } from '@/data/repository'
import type {
  SurveyState,
  RecommendationResult,
  RecommendationLocation,
} from '@/domain/types'

export const useRecommendation = () => {
  const [step, setStep] = useState<number>(1)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<RecommendationResult[]>([])
  const [likedIds, setLikedIds] = useState<
    Record<string | number, 'like' | 'dislike'>
  >({})

  const [survey, setSurvey] = useState<SurveyState>({
    age: 25,
    income: 15000000,
    preferred_district: '',
    preferred_city: '',
    rooms: 1,
    has_gym: false,
    has_parking: false,
  })
  const [hasSubmitted, setHasSubmitted] = useState<boolean>(false)
  const requestIdRef = useRef(0)
  const [locations, setLocations] = useState<RecommendationLocation[]>([])
  const [locationsLoaded, setLocationsLoaded] = useState<boolean>(false)

  /** Tải Tỉnh/Thành + Phường đang có căn trống; chọn sẵn Tỉnh/Thành nhiều căn nhất. */
  const loadLocations = useCallback(async () => {
    try {
      const data = await mobileRepository.getRecommendationLocations()
      setLocations(data)
      const first = data[0]
      if (first) {
        setSurvey(prev =>
          prev.preferred_city ? prev : { ...prev, preferred_city: first.city }
        )
      }
    } catch {
      setLocations([])
    } finally {
      setLocationsLoaded(true)
    }
  }, [])

  const updateSurvey = useCallback((fields: Partial<SurveyState>) => {
    setSurvey(prev => ({ ...prev, ...fields }))
  }, [])

  const nextStep = useCallback(() => setStep(prev => prev + 1), [])
  const prevStep = useCallback(() => setStep(prev => Math.max(1, prev - 1)), [])

  const resetSurvey = useCallback(() => {
    requestIdRef.current += 1
    setIsLoading(false)
    setStep(1)
    setResults([])
    setError(null)
    setLikedIds({})
    setHasSubmitted(false)
  }, [])

  const submitSurvey = useCallback(async () => {
    const requestId = ++requestIdRef.current
    setIsLoading(true)
    setError(null)
    try {
      const data = await mobileRepository.getRecommendations(survey)
      if (requestId !== requestIdRef.current) return
      setResults(data)
      setHasSubmitted(true)
      setStep(4) // Go to results screen directly to avoid dependency on nextStep
    } catch (err: unknown) {
      if (requestId !== requestIdRef.current) return
      const errMsg = err instanceof Error ? err.message : String(err)
      setError(
        errMsg || 'Không thể lấy gợi ý AI vào lúc này. Vui lòng thử lại sau.'
      )
    } finally {
      if (requestId === requestIdRef.current) setIsLoading(false)
    }
  }, [survey])

  const handleFeedback = useCallback(
    async (itemId: string | number, type: 'like' | 'dislike') => {
      // Optimistic UI update
      setLikedIds(prev => ({ ...prev, [itemId]: type }))
      try {
        await mobileRepository.sendFeedback({
          apartment_id: itemId,
          age: survey.age,
          income: survey.income,
          preferred_district: survey.preferred_district,
          preferred_city: survey.preferred_city,
          rooms: survey.rooms,
          has_gym: survey.has_gym,
          has_parking: survey.has_parking,
          feedback_type: type,
        })
      } catch {
        // Revert if error (optional, or just ignore for secondary action)
        setLikedIds(prev => {
          const next = { ...prev }
          delete next[itemId]
          return next
        })
      }
    },
    [survey]
  )

  return {
    step,
    survey,
    results,
    isLoading,
    error,
    likedIds,
    hasSubmitted,
    locations,
    locationsLoaded,
    loadLocations,
    updateSurvey,
    nextStep,
    prevStep,
    resetSurvey,
    submitSurvey,
    handleFeedback,
  }
}
export type UseRecommendationReturn = ReturnType<typeof useRecommendation>
