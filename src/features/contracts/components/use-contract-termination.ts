import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  acceptTerminationRequest,
  acknowledgeTerminationRequest,
  cancelTerminationRequest,
  createTerminationRequest,
  getTerminationGrounds,
  getTerminationRequests,
  isTerminationOpen,
  objectTerminationRequest,
  rejectTerminationRequest,
  type CreateTerminationInput,
  type TerminationGround,
  type TerminationRequest,
} from '../api/termination-api'

const ERROR_MESSAGES: Record<string, string> = {
  CONTRACT_TERMINATION_ACCESS_DENIED:
    'Bạn không có quyền thực hiện thao tác này với hợp đồng.',
  CONTRACT_TERMINATION_ALREADY_OPEN:
    'Hợp đồng đang có một yêu cầu chấm dứt chưa hoàn tất.',
  CONTRACT_TERMINATION_REQUIRES_ACTIVE:
    'Chỉ hợp đồng đang hiệu lực mới chấm dứt được.',
  TERMINATION_NOTICE_TOO_SHORT:
    'Ngày chấm dứt quá sớm so với thời hạn báo trước tối thiểu.',
  TERMINATION_GROUND_NOT_ALLOWED_FOR_ROLE:
    'Căn cứ này không áp dụng cho vai trò của bạn.',
  TERMINATION_EFFECTIVE_DATE_INVALID: 'Ngày chấm dứt không hợp lệ.',
  TERMINATION_EFFECTIVE_DATE_AFTER_END:
    'Ngày chấm dứt không được sau ngày hết hạn hợp đồng.',
  TERMINATION_CONTRACT_ENDS_BEFORE_NOTICE:
    'Hợp đồng hết hạn trước khi đủ thời hạn báo trước, sẽ tự kết thúc khi hết hạn.',
}

export function readApiErrorCode(cause: unknown): string | null {
  if (cause && typeof cause === 'object') {
    const withBody = cause as { body?: { code?: unknown } }
    if (
      withBody.body &&
      typeof withBody.body === 'object' &&
      typeof withBody.body.code === 'string'
    ) {
      return withBody.body.code
    }
    const withCode = cause as { code?: unknown }
    if (typeof withCode.code === 'string') {
      return withCode.code
    }
  }
  if (cause instanceof Error) {
    for (const code of Object.keys(ERROR_MESSAGES)) {
      if (cause.message.includes(code)) return code
    }
  }
  return null
}

export function describeTerminationError(
  cause: unknown,
  fallback = 'Không thực hiện được. Vui lòng thử lại.'
): string {
  const code = readApiErrorCode(cause)
  if (code && ERROR_MESSAGES[code]) {
    return ERROR_MESSAGES[code]
  }
  if (
    cause instanceof Error &&
    cause.message &&
    !cause.message.startsWith('HTTP')
  ) {
    return cause.message
  }
  return fallback
}

export interface UseContractTermination {
  requests: TerminationRequest[]
  grounds: TerminationGround[]
  openRequest: TerminationRequest | null
  isLoading: boolean
  loadError: string | null
  busy: boolean
  actionError: string | null
  reload: () => Promise<void>
  create: (input: CreateTerminationInput) => Promise<boolean>
  accept: (requestId: string) => Promise<boolean>
  reject: (requestId: string, note: string) => Promise<boolean>
  cancel: (requestId: string) => Promise<boolean>
  acknowledge: (requestId: string) => Promise<boolean>
  objectTo: (requestId: string, note: string) => Promise<boolean>
}

export function useContractTermination(
  contractId: string | null,
  onChanged?: () => void
): UseContractTermination {
  const [requests, setRequests] = useState<TerminationRequest[]>([])
  const [grounds, setGrounds] = useState<TerminationGround[]>([])
  const [isLoading, setIsLoading] = useState(Boolean(contractId))
  const [loadError, setLoadError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const reload = useCallback(async (): Promise<void> => {
    if (!contractId) {
      setRequests([])
      setGrounds([])
      setIsLoading(false)
      return
    }
    try {
      const [list, groundList] = await Promise.all([
        getTerminationRequests(contractId),
        getTerminationGrounds(contractId),
      ])
      setRequests(list)
      setGrounds(groundList)
      setLoadError(null)
    } catch (cause: unknown) {
      setLoadError(
        describeTerminationError(cause, 'Không tải được thông tin chấm dứt.')
      )
    } finally {
      setIsLoading(false)
    }
  }, [contractId])

  useEffect(() => {
    let active = true
    void (async () => {
      if (active) await reload()
    })()
    return () => {
      active = false
    }
  }, [reload])

  const run = useCallback(
    async (action: () => Promise<unknown>): Promise<boolean> => {
      setBusy(true)
      setActionError(null)
      try {
        await action()
        await reload()
        onChanged?.()
        return true
      } catch (cause: unknown) {
        setActionError(describeTerminationError(cause))
        return false
      } finally {
        setBusy(false)
      }
    },
    [onChanged, reload]
  )

  const openRequest = useMemo(
    () => requests.find(isTerminationOpen) ?? null,
    [requests]
  )

  const id = contractId ?? ''

  return {
    requests,
    grounds,
    openRequest,
    isLoading,
    loadError,
    busy,
    actionError,
    reload,
    create: input => run(() => createTerminationRequest(id, input)),
    accept: reqId =>
      run(() => {
        const target = requests.find(item => item._id === reqId)
        if (!target) {
          return Promise.reject(new Error('TERMINATION_REQUEST_NOT_FOUND'))
        }
        return acceptTerminationRequest(id, reqId, target.documentHash)
      }),
    reject: (reqId, note) =>
      run(() => rejectTerminationRequest(id, reqId, note)),
    cancel: reqId => run(() => cancelTerminationRequest(id, reqId)),
    acknowledge: reqId => run(() => acknowledgeTerminationRequest(id, reqId)),
    objectTo: (reqId, note) =>
      run(() => objectTerminationRequest(id, reqId, note)),
  }
}
