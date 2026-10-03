import { useCallback, useEffect, useRef, useState } from 'react'
import {
  cancelMobileSmartCaSigningSession,
  createMobileSmartCaSigningSession,
  getMobileSmartCaCertificates,
  pollMobileSmartCaSigningSession,
  type MobileSmartCaCertificate,
  type MobileSmartCaSigningSession,
} from '../api/contracts-api'
import {
  createSmartCaIdempotencyKey,
  getSmartCaRemainingMs,
  isTerminalSmartCaStatus,
  resolvePostSubmitState,
  startSmartCaPolling,
} from './smartca-sign-state'

export interface UseSmartCaSigningResult {
  certificates: MobileSmartCaCertificate[] | null
  certificateSerial: string
  setCertificateSerial: (serial: string) => void
  session: MobileSmartCaSigningSession | null
  isWaitingForApproval: boolean
  loadingCertificates: boolean
  submitting: boolean
  cancelling: boolean
  error: string | null
  remainingMs: number
  loadCertificates: () => Promise<void>
  submit: () => Promise<void>
  cancel: () => Promise<void>
  reset: () => void
}

function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof Error ? cause.message : fallback
}

/**
 * Luồng ký VNPT SmartCA v1 trên mobile: tạo phiên `pending` (không gửi mật
 * khẩu/OTP), người ký duyệt trong app VNPT SmartCA, màn hình tự poll tới khi
 * phiên kết thúc, quá hạn, bị hủy hoặc đóng.
 */
export function useSmartCaSigning(
  contractId: string,
  visible: boolean,
  onSigned?: () => void
): UseSmartCaSigningResult {
  const [certificates, setCertificates] = useState<
    MobileSmartCaCertificate[] | null
  >(null)
  const [certificateSerial, setCertificateSerial] = useState('')
  const [session, setSession] = useState<MobileSmartCaSigningSession | null>(
    null
  )
  const [loadingCertificates, setLoadingCertificates] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [idempotencyKey, setIdempotencyKey] = useState(
    createSmartCaIdempotencyKey
  )
  const [now, setNow] = useState(() => Date.now())
  const onSignedRef = useRef(onSigned)
  useEffect(() => {
    onSignedRef.current = onSigned
  }, [onSigned])

  const applySession = useCallback(
    (next: MobileSmartCaSigningSession): void => {
      setSession(next)
      setIdempotencyKey(
        previous => resolvePostSubmitState(next.status, previous).idempotencyKey
      )
      if (next.status === 'signed') onSignedRef.current?.()
    },
    []
  )

  const isWaitingForApproval =
    session !== null && !isTerminalSmartCaStatus(session.status)
  const sessionId = session?.id
  const expiresAt = session?.expiresAt
  const remainingMs =
    isWaitingForApproval && expiresAt
      ? getSmartCaRemainingMs(expiresAt, now)
      : 0

  useEffect(() => {
    if (!visible || !isWaitingForApproval) return
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return (): void => clearInterval(timer)
  }, [visible, isWaitingForApproval])

  useEffect(() => {
    if (!visible || !isWaitingForApproval || !sessionId || !expiresAt) return
    return startSmartCaPolling({
      expiresAt,
      poll: () => pollMobileSmartCaSigningSession(contractId, sessionId),
      onSession: applySession,
    })
  }, [
    visible,
    isWaitingForApproval,
    contractId,
    sessionId,
    expiresAt,
    applySession,
  ])

  const loadCertificates = useCallback(async (): Promise<void> => {
    setLoadingCertificates(true)
    setError(null)
    try {
      const result = await getMobileSmartCaCertificates(contractId)
      setCertificates(result.certificates)
      setCertificateSerial(
        result.certificates.length === 1
          ? (result.certificates[0]?.serialNumber ?? '')
          : ''
      )
    } catch (cause: unknown) {
      setCertificates(null)
      setCertificateSerial('')
      setError(errorMessage(cause, 'Không tải được chứng thư.'))
    } finally {
      setLoadingCertificates(false)
    }
  }, [contractId])

  useEffect(() => {
    if (visible) void loadCertificates()
  }, [visible, loadCertificates])

  const submit = useCallback(async (): Promise<void> => {
    if (!certificateSerial) return
    setSubmitting(true)
    setError(null)
    try {
      applySession(
        await createMobileSmartCaSigningSession(contractId, {
          idempotencyKey,
          certificateSerial,
        })
      )
    } catch (cause: unknown) {
      setError(errorMessage(cause, 'Không thể gửi yêu cầu ký SmartCA.'))
    } finally {
      setSubmitting(false)
    }
  }, [contractId, idempotencyKey, certificateSerial, applySession])

  const cancel = useCallback(async (): Promise<void> => {
    if (!sessionId) return
    setCancelling(true)
    setError(null)
    try {
      applySession(
        await cancelMobileSmartCaSigningSession(contractId, sessionId)
      )
    } catch (cause: unknown) {
      setError(errorMessage(cause, 'Không thể hủy phiên ký SmartCA.'))
    } finally {
      setCancelling(false)
    }
  }, [contractId, sessionId, applySession])

  const reset = useCallback((): void => {
    setSession(null)
    setError(null)
  }, [])

  return {
    certificates,
    certificateSerial,
    setCertificateSerial,
    session,
    isWaitingForApproval,
    loadingCertificates,
    submitting,
    cancelling,
    error,
    remainingMs,
    loadCertificates,
    submit,
    cancel,
    reset,
  }
}
