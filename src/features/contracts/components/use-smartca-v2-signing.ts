import { useCallback, useEffect, useRef, useState } from 'react'
import {
  cancelMobileSmartCaSigningSession,
  pollMobileSmartCaSigningSession,
  submitMobileSmartCaV2Sign,
  type MobileSmartCaSigningSession,
} from '../api/contracts-api'
import {
  createSmartCaIdempotencyKey,
  isTerminalSmartCaStatus,
} from './smartca-sign-state'
import { describeSmartCaV2Error } from '../lib/smartca-v2-error'

export interface UseSmartCaV2SigningResult {
  password: string
  setPassword: (value: string) => void
  otp: string
  setOtp: (value: string) => void
  session: MobileSmartCaSigningSession | null
  submitting: boolean
  checking: boolean
  cancelling: boolean
  error: string | null
  submit: () => Promise<void>
  checkStatus: () => Promise<void>
  cancel: () => Promise<void>
}

/**
 * Luồng ký VNPT SmartCA v2 trên mobile: người dùng tự nhập mật khẩu + OTP
 * SmartCA, không mở app ngoài (khác v1 dùng deep-link). Backend ký và xác
 * nhận ngay trong cùng một lượt gọi.
 */
export function useSmartCaV2Signing(
  contractId: string,
  onSigned?: () => void
): UseSmartCaV2SigningResult {
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [session, setSession] = useState<MobileSmartCaSigningSession | null>(
    null
  )
  const [submitting, setSubmitting] = useState(false)
  const [checking, setChecking] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const idempotencyKeyRef = useRef(createSmartCaIdempotencyKey())
  const onSignedRef = useRef(onSigned)
  useEffect(() => {
    onSignedRef.current = onSigned
  }, [onSigned])

  const applySession = useCallback(
    (next: MobileSmartCaSigningSession): void => {
      setSession(next)
      if (next.status === 'signed') onSignedRef.current?.()
      if (isTerminalSmartCaStatus(next.status) && next.status !== 'signed') {
        idempotencyKeyRef.current = createSmartCaIdempotencyKey()
      }
    },
    []
  )

  const submit = useCallback(async (): Promise<void> => {
    if (!password || !otp) return
    setSubmitting(true)
    setError(null)
    try {
      const result = await submitMobileSmartCaV2Sign(contractId, {
        password,
        otp,
        idempotencyKey: idempotencyKeyRef.current,
      })
      applySession(result)
    } catch (caught: unknown) {
      setError(
        caught instanceof Error
          ? describeSmartCaV2Error(caught.message)
          : 'Không thể gửi yêu cầu ký VNPT SmartCA.'
      )
    } finally {
      // Mật khẩu và OTP chỉ dùng một lần, không giữ lại trong state.
      setPassword('')
      setOtp('')
      setSubmitting(false)
    }
  }, [applySession, contractId, otp, password])

  const checkStatus = useCallback(async (): Promise<void> => {
    if (!session?.id || isTerminalSmartCaStatus(session.status)) return
    setChecking(true)
    setError(null)
    try {
      applySession(
        await pollMobileSmartCaSigningSession(contractId, session.id)
      )
    } catch (caught: unknown) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Không thể kiểm tra kết quả ký VNPT SmartCA.'
      )
    } finally {
      setChecking(false)
    }
  }, [applySession, contractId, session])

  const cancel = useCallback(async (): Promise<void> => {
    if (!session?.id) return
    setCancelling(true)
    setError(null)
    try {
      applySession(
        await cancelMobileSmartCaSigningSession(contractId, session.id)
      )
    } catch (caught: unknown) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Không thể hủy phiên ký VNPT SmartCA.'
      )
    } finally {
      setCancelling(false)
    }
  }, [applySession, contractId, session])

  return {
    password,
    setPassword,
    otp,
    setOtp,
    session,
    submitting,
    checking,
    cancelling,
    error,
    submit,
    checkStatus,
    cancel,
  }
}
