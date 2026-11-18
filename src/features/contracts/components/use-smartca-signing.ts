import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState, type AppStateStatus } from 'react-native'
import { readSmartCaMobileConfig } from '../../../shared/config/smartca-config'
import {
  cancelMobileSmartCaSigningSession,
  createMobileSmartCaSigningSession,
  getMobileSmartCaCertificates,
  pollMobileSmartCaSigningSession,
  type MobileSmartCaCertificate,
  type MobileSmartCaSigningSession,
} from '../api/contracts-api'
import type {
  SmartCaNativeAdapter,
  SmartCaNativeResult,
} from '../smartca/smartca-native-adapter'
import {
  certificateChoiceProblem,
  defaultCertificateSerial,
} from '../lib/smartca-certificate-label'
import { describeSmartCaV2Error } from '../lib/smartca-v2-error'
import { createDefaultSmartCaNativeAdapter } from '../smartca/smartca-native-bridge'
import {
  completeSmartCaReconciliation,
  createSmartCaIdempotencyKey,
  createSmartCaReconciliationState,
  getSmartCaRemainingMs,
  isTerminalSmartCaStatus,
  planSmartCaReconciliation,
  resolvePostSubmitState,
  type SmartCaReconciliationSignal,
  type SmartCaReconciliationState,
} from './smartca-sign-state'

export type SmartCaAppState = AppStateStatus

export interface UseSmartCaSigningDependencies {
  createNativeAdapter: (
    getActiveTransactionId?: () => string | null | undefined
  ) => SmartCaNativeAdapter
  readConfig: typeof readSmartCaMobileConfig
  now: () => number
  addAppStateListener: (
    listener: (state: SmartCaAppState) => void
  ) => () => void
}

export interface UseSmartCaSigningResult {
  certificates: MobileSmartCaCertificate[] | null
  certificateSerial: string
  setCertificateSerial: (serial: string) => void
  /** Set when an ordinary certificate is chosen although an integrated one exists. */
  certificateProblem: string | null
  session: MobileSmartCaSigningSession | null
  nativeResult: SmartCaNativeResult | null
  verifying: boolean
  isWaitingForApproval: boolean
  loadingCertificates: boolean
  submitting: boolean
  cancelling: boolean
  checking: boolean
  error: string | null
  remainingMs: number
  loadCertificates: () => Promise<void>
  submit: () => Promise<void>
  openSmartCa: () => Promise<void>
  checkStatus: () => Promise<void>
  cancel: () => Promise<void>
  reset: () => void
}

const DEFAULT_DEPENDENCIES: UseSmartCaSigningDependencies = {
  createNativeAdapter: createDefaultSmartCaNativeAdapter,
  readConfig: readSmartCaMobileConfig,
  now: Date.now,
  addAppStateListener: listener => {
    const subscription = AppState.addEventListener('change', listener)
    return () => subscription.remove()
  },
}

function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof Error ? cause.message : fallback
}

export function useSmartCaSigning(
  contractId: string,
  visible: boolean,
  onSigned?: () => void,
  dependencies: UseSmartCaSigningDependencies = DEFAULT_DEPENDENCIES
): UseSmartCaSigningResult {
  const [certificates, setCertificates] = useState<
    MobileSmartCaCertificate[] | null
  >(null)
  const [certificateSerial, setCertificateSerial] = useState('')
  const [session, setSession] = useState<MobileSmartCaSigningSession | null>(
    null
  )
  const [nativeResult, setNativeResult] = useState<SmartCaNativeResult | null>(
    null
  )
  const [verifying, setVerifying] = useState(false)
  const [loadingCertificates, setLoadingCertificates] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [idempotencyKey, setIdempotencyKey] = useState(
    createSmartCaIdempotencyKey
  )
  const [now, setNow] = useState(dependencies.now)
  const adapterRef = useRef<SmartCaNativeAdapter | null>(null)
  const sessionRef = useRef<MobileSmartCaSigningSession | null>(null)
  const reconciliationRef = useRef<SmartCaReconciliationState>(
    createSmartCaReconciliationState()
  )
  const previousAppStateRef = useRef<SmartCaAppState>('active')
  const signedNotificationsRef = useRef(new Set<string>())
  const onSignedRef = useRef(onSigned)

  useEffect(() => {
    onSignedRef.current = onSigned
  }, [onSigned])

  const applySession = useCallback(
    (next: MobileSmartCaSigningSession): void => {
      const previous = sessionRef.current
      const beginsNewAttempt =
        previous?.id !== next.id ||
        (previous !== null &&
          isTerminalSmartCaStatus(previous.status) &&
          !isTerminalSmartCaStatus(next.status))
      if (beginsNewAttempt) {
        reconciliationRef.current = createSmartCaReconciliationState()
      }
      sessionRef.current = next
      setSession(next)
      setNow(dependencies.now())
      setIdempotencyKey(
        current => resolvePostSubmitState(next.status, current).idempotencyKey
      )
      if (next.status !== 'signed') return

      setVerifying(false)
      const notificationKey = next.id ?? next.providerTransactionId
      if (signedNotificationsRef.current.has(notificationKey)) return
      signedNotificationsRef.current.add(notificationKey)
      onSignedRef.current?.()
    },
    [dependencies]
  )

  const reconcile = useCallback(
    async (signal: SmartCaReconciliationSignal): Promise<void> => {
      const current = sessionRef.current
      if (!current?.id || isTerminalSmartCaStatus(current.status)) return

      const plan = planSmartCaReconciliation(
        reconciliationRef.current,
        signal,
        dependencies.now()
      )
      reconciliationRef.current = plan.state
      if (!plan.shouldStart) return

      const pollSessionId = current.id
      setChecking(true)
      setError(null)
      try {
        const next = await pollMobileSmartCaSigningSession(
          contractId,
          pollSessionId
        )
        // Ignore a response for a session that was replaced or reset while
        // this poll was in flight.
        if (sessionRef.current?.id !== pollSessionId) return
        applySession(next)
        if (
          next.status !== 'pending' &&
          next.status !== 'pending-user-confirmation'
        ) {
          setVerifying(false)
        }
      } catch (cause: unknown) {
        setError(errorMessage(cause, 'Không thể kiểm tra trạng thái SmartCA.'))
      } finally {
        reconciliationRef.current = completeSmartCaReconciliation(
          reconciliationRef.current
        )
        setChecking(false)
      }
    },
    [applySession, contractId, dependencies]
  )

  const handleNativeResult = useCallback(
    (result: SmartCaNativeResult): void => {
      setNativeResult(result)
      if (result.kind === 'unavailable') return
      setVerifying(result.kind === 'approved')
      void reconcile('native-callback')
    },
    [reconcile]
  )

  useEffect(() => {
    if (!visible) return
    const adapter = dependencies.createNativeAdapter(
      () => sessionRef.current?.providerTransactionId
    )
    adapterRef.current = adapter
    const unsubscribe = adapter.subscribe(handleNativeResult)
    return (): void => {
      unsubscribe()
      adapter.dispose()
      if (adapterRef.current === adapter) adapterRef.current = null
    }
  }, [dependencies, handleNativeResult, visible])

  useEffect(() => {
    if (!visible) return
    return dependencies.addAppStateListener(nextState => {
      const previousState = previousAppStateRef.current
      previousAppStateRef.current = nextState
      if (
        nextState === 'active' &&
        (previousState === 'background' || previousState === 'inactive')
      ) {
        void reconcile('foreground')
      }
    })
  }, [dependencies, reconcile, visible])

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
    setNow(dependencies.now())
    const timer = setInterval(() => setNow(dependencies.now()), 1000)
    return (): void => clearInterval(timer)
  }, [dependencies, isWaitingForApproval, visible])

  useEffect(() => {
    if (!visible || !isWaitingForApproval || !sessionId || remainingMs > 0) {
      return
    }
    void reconcile('expiry')
  }, [isWaitingForApproval, reconcile, remainingMs, sessionId, visible])

  const loadCertificates = useCallback(async (): Promise<void> => {
    setLoadingCertificates(true)
    setError(null)
    try {
      const result = await getMobileSmartCaCertificates(contractId)
      setCertificates(result.certificates)
      setCertificateSerial(defaultCertificateSerial(result.certificates))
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
  }, [loadCertificates, visible])

  const openSessionInSmartCa = useCallback(
    async (target: MobileSmartCaSigningSession): Promise<void> => {
      const adapter = adapterRef.current
      if (!adapter) {
        setNativeResult({ kind: 'unavailable', reason: 'native_missing' })
        return
      }
      try {
        const config = dependencies.readConfig()
        const result = await adapter.open({
          clientId: config.clientId,
          transactionId: target.providerTransactionId,
          environment: config.environment,
        })
        if (result) handleNativeResult(result)
      } catch (cause: unknown) {
        setError(errorMessage(cause, 'Cấu hình VNPT SmartCA không hợp lệ.'))
      }
    },
    [dependencies, handleNativeResult]
  )

  const certificateProblem = certificateChoiceProblem(
    certificates,
    certificateSerial
  )

  const submit = useCallback(async (): Promise<void> => {
    if (!certificateSerial || certificateProblem) return
    setSubmitting(true)
    setError(null)
    setNativeResult(null)
    setVerifying(false)
    try {
      const next = await createMobileSmartCaSigningSession(contractId, {
        idempotencyKey,
        certificateSerial,
      })
      applySession(next)
      await openSessionInSmartCa(next)
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? describeSmartCaV2Error(cause.message)
          : 'Không thể gửi yêu cầu ký SmartCA.'
      )
    } finally {
      setSubmitting(false)
    }
  }, [
    applySession,
    certificateProblem,
    certificateSerial,
    contractId,
    idempotencyKey,
    openSessionInSmartCa,
  ])

  const openSmartCa = useCallback(async (): Promise<void> => {
    const current = sessionRef.current
    if (!current || isTerminalSmartCaStatus(current.status)) return
    await openSessionInSmartCa(current)
  }, [openSessionInSmartCa])

  const checkStatus = useCallback(async (): Promise<void> => {
    await reconcile('manual')
  }, [reconcile])

  const cancel = useCallback(async (): Promise<void> => {
    const current = sessionRef.current
    if (!current?.id) return
    setCancelling(true)
    setError(null)
    try {
      applySession(
        await cancelMobileSmartCaSigningSession(contractId, current.id)
      )
    } catch (cause: unknown) {
      setError(errorMessage(cause, 'Không thể hủy phiên ký SmartCA.'))
    } finally {
      setCancelling(false)
    }
  }, [applySession, contractId])

  const reset = useCallback((): void => {
    sessionRef.current = null
    reconciliationRef.current = createSmartCaReconciliationState()
    setSession(null)
    setNativeResult(null)
    setVerifying(false)
    setError(null)
  }, [])

  return {
    certificates,
    certificateSerial,
    setCertificateSerial,
    certificateProblem,
    session,
    nativeResult,
    verifying,
    isWaitingForApproval,
    loadingCertificates,
    submitting,
    cancelling,
    checking,
    error,
    remainingMs,
    loadCertificates,
    submit,
    openSmartCa,
    checkStatus,
    cancel,
    reset,
  }
}
