import { useCallback, useEffect, useState } from 'react'
import {
  acknowledgeDepositRefund,
  confirmMoveOutHandover,
  disputeDepositStatement,
  disputeMoveOutHandover,
  getDepositStatement,
  getMoveOutHandover,
  reportMoveOutDiscrepancy,
  respondToDepositStatement,
  type DepositStatement,
  type LineResponseInput,
  type MoveOutHandover,
} from '../api/move-out-api'
import { deriveMoveOutStage, type MoveOutStage } from './move-out-state'

export interface MoveOutActions {
  confirmHandover: () => Promise<void>
  objectHandover: (note: string) => Promise<void>
  disputeHandover: (note: string) => Promise<void>
  respond: (responses: LineResponseInput[]) => Promise<void>
  disputeStatement: (note: string) => Promise<void>
  acknowledgeRefund: (refundId: string) => Promise<void>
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
    async (task: () => Promise<unknown>, fallback: string): Promise<void> => {
      setBusy(true)
      setError(null)
      try {
        await task()
        await reload()
      } catch (cause: unknown) {
        setError(errorMessage(cause, fallback))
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
