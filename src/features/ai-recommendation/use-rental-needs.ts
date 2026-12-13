import { useCallback, useEffect, useMemo, useState } from 'react'
import { mobileRepository } from '@/data/repository'
import type {
  RecommendationLocation,
  RentalNeeds,
  RentalNeedsInput,
} from '@/domain/types'

export const RENTAL_BUDGET_MIN = 500_000
export const RENTAL_BUDGET_MAX = 500_000_000

export const DEFAULT_RENTAL_NEEDS: RentalNeedsInput = {
  monthlyBudget: 5_000_000,
  city: '',
  ward: '',
  bedrooms: 1,
  needsGym: false,
  needsParking: false,
}

function toInput(needs: RentalNeeds): RentalNeedsInput {
  return {
    monthlyBudget: needs.monthlyBudget,
    city: needs.city,
    ward: needs.ward,
    bedrooms: needs.bedrooms,
    needsGym: needs.needsGym,
    needsParking: needs.needsParking,
  }
}

/** Thông báo lỗi ngân sách; `null` khi hợp lệ. */
export function budgetError(value: number): string | null {
  if (!Number.isInteger(value) || value < RENTAL_BUDGET_MIN) {
    return 'Ngân sách tối thiểu 500.000 đ'
  }
  if (value > RENTAL_BUDGET_MAX) return 'Ngân sách tối đa 500.000.000 đ'
  return null
}

export interface UseRentalNeedsReturn {
  form: RentalNeedsInput
  setField: <K extends keyof RentalNeedsInput>(
    key: K,
    value: RentalNeedsInput[K]
  ) => void
  locations: RecommendationLocation[]
  wards: RecommendationLocation['wards']
  /** ISO time lần lưu gần nhất; `null` khi chưa từng lưu. */
  savedAt: string | null
  isLoading: boolean
  isSaving: boolean
  saveError: string | null
  justSaved: boolean
  canSave: boolean
  save: () => Promise<void>
}

/** Tải, chỉnh và lưu (ghi đè) nhu cầu thuê nhà của người dùng. */
export function useRentalNeeds(): UseRentalNeedsReturn {
  const [saved, setSaved] = useState<RentalNeeds | null>(null)
  const [locations, setLocations] = useState<RecommendationLocation[]>([])
  const [draft, setDraft] = useState<RentalNeedsInput | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [justSaved, setJustSaved] = useState(false)

  useEffect(() => {
    let active = true
    void Promise.allSettled([
      mobileRepository.getRentalNeeds(),
      mobileRepository.getRecommendationLocations(),
    ]).then(([needsRes, locationsRes]) => {
      if (!active) return
      if (needsRes.status === 'fulfilled') setSaved(needsRes.value)
      if (locationsRes.status === 'fulfilled') setLocations(locationsRes.value)
      setIsLoading(false)
    })
    return (): void => {
      active = false
    }
  }, [])

  // Giá trị nền: bản đã lưu, nếu chưa có thì mặc định với Tỉnh/Thành nhiều căn nhất
  const base = useMemo<RentalNeedsInput>(
    () =>
      saved
        ? toInput(saved)
        : { ...DEFAULT_RENTAL_NEEDS, city: locations[0]?.city ?? '' },
    [saved, locations]
  )
  const form = draft ?? base

  const setField = useCallback(
    <K extends keyof RentalNeedsInput>(key: K, value: RentalNeedsInput[K]) => {
      setJustSaved(false)
      setDraft(prev => {
        const next = { ...(prev ?? base), [key]: value }
        // Đổi Tỉnh/Thành thì Phường cũ không còn hợp lệ
        if (key === 'city') next.ward = ''
        return next
      })
    },
    [base]
  )

  const canSave =
    !budgetError(form.monthlyBudget) && form.city.trim() !== '' && !isSaving

  const save = useCallback(async (): Promise<void> => {
    setIsSaving(true)
    setSaveError(null)
    setJustSaved(false)
    try {
      const result = await mobileRepository.saveRentalNeeds(form)
      setSaved(result)
      setDraft(null)
      setJustSaved(true)
    } catch (error: unknown) {
      setSaveError(
        error instanceof Error && error.message
          ? error.message
          : 'Không thể lưu nhu cầu. Vui lòng thử lại.'
      )
    } finally {
      setIsSaving(false)
    }
  }, [form])

  const wards = useMemo(
    () => locations.find(l => l.city === form.city)?.wards ?? [],
    [locations, form.city]
  )

  return {
    form,
    setField,
    locations,
    wards,
    savedAt: saved?.updatedAt ?? null,
    isLoading,
    isSaving,
    saveError,
    justSaved,
    canSave,
    save,
  }
}
