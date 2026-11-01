import { useCallback, useEffect, useState } from 'react'
import {
  getMobileSigningMethods,
  type MobileSigningMethod,
  type MobileSigningMethodId,
} from '../api/contracts-api'

export interface UseSigningMethodsResult {
  methods: MobileSigningMethod[]
  selected: MobileSigningMethodId | null
  select: (id: MobileSigningMethodId) => void
  loading: boolean
  error: string | null
  reload: () => void
}

/** Phương thức ký mobile chưa hỗ trợ; sinh trắc + Smart OTP chỉ có trên web. */
export const MOBILE_UNSUPPORTED_METHODS: readonly MobileSigningMethodId[] = [
  'biometric_smart_otp',
]

function isUsable(method: MobileSigningMethod): boolean {
  if (method.id === 'dev_sign' && !__DEV__) return false
  return method.available && !MOBILE_UNSUPPORTED_METHODS.includes(method.id)
}

export function useSigningMethods(
  contractId: string,
  enabled: boolean
): UseSigningMethodsResult {
  const [methods, setMethods] = useState<MobileSigningMethod[]>([])
  const [selected, setSelected] = useState<MobileSigningMethodId | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!enabled) return
    let active = true
    setLoading(true)
    setError(null)
    getMobileSigningMethods(contractId)
      .then(all => {
        if (!active) return
        // SmartCA v2 (mật khẩu + OTP) đã bỏ khỏi giao diện.
        const list = all.filter(item => item.id !== 'smartca_v2')
        setMethods(list)
        setSelected(
          current =>
            list.find(item => item.id === current && isUsable(item))?.id ??
            list.find(isUsable)?.id ??
            null
        )
      })
      .catch((cause: unknown) => {
        if (!active) return
        setMethods([])
        setSelected(null)
        setError(
          cause instanceof Error
            ? cause.message
            : 'Không tải được danh sách phương thức ký.'
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [contractId, enabled, attempt])

  const reload = useCallback(() => setAttempt(value => value + 1), [])

  return { methods, selected, select: setSelected, loading, error, reload }
}
