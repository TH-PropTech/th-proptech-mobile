import { useCallback, useEffect, useState } from 'react'
import {
  describeChangeRequestError,
  newChangeRequestKey,
  type ChangeRequestDraft,
} from './change-request-state'
import {
  acceptChangeRequest,
  cancelChangeRequest,
  createChangeRequest,
  getChangeRequests,
  rejectChangeRequest,
  type ContractChangeRequest,
} from '../api/change-requests-api'

export interface ChangeRequestsState {
  items: ContractChangeRequest[]
  /** Hợp đồng đã khóa nội dung: không tạo thêm yêu cầu được nữa. */
  locked: boolean
  /** Báo lỗi riêng của biểu mẫu gửi yêu cầu, tách khỏi lỗi tải danh sách. */
  createError: string | null
  create: (draft: ChangeRequestDraft) => Promise<boolean>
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

/** Tải, gửi và phản hồi yêu cầu chỉnh sửa hợp đồng nháp. */
export function useChangeRequests(
  contractId: string | null,
  onApplied?: () => void
): ChangeRequestsState {
  const [items, setItems] = useState<ContractChangeRequest[]>([])
  const [locked, setLocked] = useState(true)
  const [commercialRevision, setCommercialRevision] = useState(0)
  const [createError, setCreateError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(Boolean(contractId))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async (): Promise<void> => {
    if (!contractId) return
    try {
      const result = await getChangeRequests(contractId)
      setItems(result.items)
      setLocked(result.locked)
      setCommercialRevision(result.commercialRevision)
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

  const create = useCallback(
    async (draft: ChangeRequestDraft): Promise<boolean> => {
      if (!contractId) return false
      setBusy(true)
      setCreateError(null)
      try {
        await createChangeRequest(contractId, {
          changes: draft.changes,
          reason: draft.reason,
          expectedRevision: commercialRevision,
          idempotencyKey: newChangeRequestKey(),
        })
        await reload()
        return true
      } catch (cause: unknown) {
        setCreateError(describeChangeRequestError(cause))
        return false
      } finally {
        setBusy(false)
      }
    },
    [commercialRevision, contractId, reload]
  )

  return {
    items,
    locked,
    createError,
    create,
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
