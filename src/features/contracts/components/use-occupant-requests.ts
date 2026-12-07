import { useCallback, useEffect, useState } from 'react'
import {
  createOccupantRequest,
  getOccupantRequests,
  respondToOccupantCounter,
  type CreateOccupantRequestInput,
  type OccupantRequestList,
} from '../api/occupant-requests-api'

export interface OccupantRequestsState {
  data: OccupantRequestList | null
  isLoading: boolean
  busy: boolean
  error: string | null
  submit: (input: CreateOccupantRequestInput) => Promise<boolean>
  respond: (requestId: string, accept: boolean) => Promise<void>
  reload: () => Promise<void>
}

const errorMessage = (cause: unknown, fallback: string): string =>
  cause instanceof Error && cause.message ? cause.message : fallback

/** Khách thuê gửi và theo dõi yêu cầu thêm người ở; Chủ nhà quyết định trên web. */
export function useOccupantRequests(
  contractId: string | null,
  onAgreed?: () => void
): OccupantRequestsState {
  const [data, setData] = useState<OccupantRequestList | null>(null)
  const [isLoading, setIsLoading] = useState(Boolean(contractId))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async (): Promise<void> => {
    if (!contractId) return
    try {
      setData(await getOccupantRequests(contractId))
      setError(null)
    } catch (cause: unknown) {
      setError(errorMessage(cause, 'Không tải được yêu cầu thêm người ở.'))
    } finally {
      setIsLoading(false)
    }
  }, [contractId])

  useEffect(() => {
    void reload()
  }, [reload])

  const run = useCallback(
    async (task: () => Promise<unknown>): Promise<boolean> => {
      setBusy(true)
      setError(null)
      try {
        await task()
        await reload()
        return true
      } catch (cause: unknown) {
        setError(errorMessage(cause, 'Không thực hiện được thao tác.'))
        return false
      } finally {
        setBusy(false)
      }
    },
    [reload]
  )

  return {
    data,
    isLoading,
    busy,
    error,
    reload,
    submit: input =>
      contractId
        ? run(() => createOccupantRequest(contractId, input))
        : Promise.resolve(false),
    respond: async (requestId, accept) => {
      if (!contractId) return
      const ok = await run(() =>
        respondToOccupantCounter(contractId, requestId, accept)
      )
      if (ok && accept) onAgreed?.()
    },
  }
}
