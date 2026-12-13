import { useCallback, useEffect, useState } from 'react'
import {
  acknowledgeDepositRefund,
  confirmMoveOutHandover,
  disputeDepositStatement,
  disputeMoveOutHandover,
  getDepositStatement,
  getMoveOutHandover,
  reportMoveOutDiscrepancy,
  reportMoveOutReturned,
  respondToDepositStatement,
  type DepositStatement,
  type LineResponseInput,
  type MoveOutHandover,
} from '../api/move-out-api'
import { deriveMoveOutStage, type MoveOutStage } from './move-out-state'

export interface MoveOutActions {
  /** Mỗi hành động trả `true` khi gửi thành công, `false` khi lỗi (lỗi nằm trong `state.error`). */
  confirmHandover: () => Promise<boolean>
  objectHandover: (note: string) => Promise<boolean>
  disputeHandover: (note: string) => Promise<boolean>
  respond: (responses: LineResponseInput[]) => Promise<boolean>
  disputeStatement: (note: string) => Promise<boolean>
  acknowledgeRefund: (refundId: string) => Promise<boolean>
  /** Khách báo đã trả nhà; `returnedAt` dạng YYYY-MM-DD. */
  reportReturned: (returnedAt: string, note: string) => Promise<boolean>
}

export interface MoveOutState {
  stage: MoveOutStage
  handover: MoveOutHandover | null
  statement: DepositStatement | null
  isLoading: boolean
  busy: boolean
  error: string | null
  actions: MoveOutActions
  reload: () => Promise<void>
}

const errorMessage = (cause: unknown, fallback: string): string =>
  cause instanceof Error && cause.message ? cause.message : fallback

/** Loads the real move-out handover and deposit statement (404 = not started). */
export function useMoveOut(contractId: string | null): MoveOutState {
  const [handover, setHandover] = useState<MoveOutHandover | null>(null)
  const [statement, setStatement] = useState<DepositStatement | null>(null)
  const [isLoading, setIsLoading] = useState(Boolean(contractId))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async (): Promise<void> => {
    if (!contractId) return
    try {
      const [nextHandover, nextStatement] = await Promise.all([
        getMoveOutHandover(contractId),
        getDepositStatement(contractId),
      ])
      setHandover(nextHandover)
      setStatement(nextStatement)
      setError(null)
    } catch (cause: unknown) {
      setError(errorMessage(cause, 'Không tải được thông tin trả nhà.'))
    } finally {
      setIsLoading(false)
    }
  }, [contractId])

  useEffect(() => {
    void reload()
  }, [reload])

  const run = useCallback(
    async (
      task: () => Promise<unknown>,
      fallback: string
    ): Promise<boolean> => {
      setBusy(true)
      setError(null)
      try {
        await task()
        await reload()
        return true
      } catch (cause: unknown) {
        setError(errorMessage(cause, fallback))
        return false
      } finally {
        setBusy(false)
      }
    },
    [reload]
  )

  const id = contractId ?? ''
  const hash = handover?.handoverHash ?? ''
  const actions: MoveOutActions = {
    confirmHandover: () =>
      run(
        () => confirmMoveOutHandover(id, hash),
        'Không thể xác nhận biên bản trả nhà.'
      ),
    objectHandover: note =>
      run(
        () => reportMoveOutDiscrepancy(id, hash, note),
        'Không thể gửi phản đối biên bản.'
      ),
    disputeHandover: note =>
      run(
        () => disputeMoveOutHandover(id, note),
        'Không thể gửi yêu cầu tranh chấp.'
      ),
    respond: responses =>
      run(
        () => respondToDepositStatement(id, responses),
        'Không thể gửi phản hồi khấu trừ.'
      ),
    disputeStatement: note =>
      run(
        () => disputeDepositStatement(id, note),
        'Không thể gửi yêu cầu tranh chấp.'
      ),
    acknowledgeRefund: refundId =>
      run(
        () => acknowledgeDepositRefund(id, refundId),
        'Không thể xác nhận đã nhận hoàn cọc.'
      ),
    reportReturned: (returnedAt, note) =>
      run(
        () =>
          reportMoveOutReturned(id, {
            // Giữa trưa giờ Việt Nam để ngày không lệch.
            returnedAt: `${returnedAt}T12:00:00+07:00`,
            ...(note.trim() ? { note: note.trim() } : {}),
          }),
        'Không thể gửi báo đã trả nhà.'
      ),
  }

  return {
    stage: deriveMoveOutStage(handover, statement),
    handover,
    statement,
    isLoading,
    busy,
    error,
    actions,
    reload,
  }
}
