import { useCallback, useEffect, useState } from 'react'
import {
  acceptChangeRequest,
  cancelChangeRequest,
  getChangeRequests,
  rejectChangeRequest,
  type ContractChangeRequest,
} from '../api/change-requests-api'

export interface ChangeRequestsState {
  items: ContractChangeRequest[]
  isLoading: boolean
  busy: boolean
  error: string | null
  accept: (requestId: string) => Promise<void>
  reject: (requestId: string, reason: string) => Promise<void>
  withdraw: (requestId: string, reason: string) => Promise<void>
  reload: () => Promise<void>
}

const errorMessage = (cause: unknown, fallback: string): string =>
  cause instanceof Error && cause.message ? cause.message : fallback

/** Tải yêu cầu chỉnh sửa hợp đồng nháp; mobile chỉ phản hồi, việc tạo yêu cầu làm trên web. */
export function useChangeRequests(
  contractId: string | null,
  onApplied?: () => void
): ChangeRequestsState {
  const [items, setItems] = useState<ContractChangeRequest[]>([])
  const [isLoading, setIsLoading] = useState(Boolean(contractId))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async (): Promise<void> => {
    if (!contractId) return
    try {
      const result = await getChangeRequests(contractId)
      setItems(result.items)
      setError(null)
    } catch (cause: unknown) {
      setError(errorMessage(cause, 'Không tải được yêu cầu chỉnh sửa.'))
    } finally {
      setIsLoading(false)
    }
  }, [contractId])

  useEffect(() => {
    void reload()
  }, [reload])

  const run = useCallback(
    async (task: () => Promise<unknown>, applied: boolean): Promise<void> => {
      setBusy(true)
      setError(null)
      try {
        await task()
        await reload()
        if (applied) onApplied?.()
      } catch (cause: unknown) {
        setError(errorMessage(cause, 'Không thực hiện được thao tác.'))
      } finally {
        setBusy(false)
      }
    },
    [onApplied, reload]
  )

  return {
    items,
    isLoading,
    busy,
    error,
    accept: requestId =>
      contractId
        ? run(() => acceptChangeRequest(contractId, requestId), true)
        : Promise.resolve(),
    reject: (requestId, reason) =>
      contractId
        ? run(() => rejectChangeRequest(contractId, requestId, reason), false)
        : Promise.resolve(),
    withdraw: (requestId, reason) =>
      contractId
        ? run(() => cancelChangeRequest(contractId, requestId, reason), false)
        : Promise.resolve(),
    reload,
  }
}
