import { useCallback, useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useFocusEffect } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useApp } from '@/hooks/use-app'
import { usePullRefresh } from '@/hooks/use-pull-refresh'
import { themeColors } from '@/shared/config/theme'
import { AppHeader } from '@/shared/ui/app-header'
import { Button } from '@/shared/ui/button'
import { Screen } from '@/shared/ui/screen'
import { Skeleton } from '@/shared/ui/skeleton'
import { ASSISTANT_FAB_CLEARANCE } from '@/screens/assistant/assistant-fab'
import {
  getMobileContract,
  getMobileContractView,
  type MobileContract,
  type MobileContractView,
} from '@/features/contracts/api/contracts-api'
import { MobileContractTrustPanel } from '@/features/contracts/components/contract-trust-panel'
import {
  ContractAmendmentsCard,
  ContractDocumentCard,
} from '@/features/contracts/components/contract-document-cards'
import {
  ContractPartiesCard,
  ContractProgressCard,
  ContractSummaryCard,
  NextActionCard,
} from '@/features/contracts/components/contract-overview-cards'
import { MoveOutCards } from '@/features/contracts/components/MoveOutCards'
import { LandlordMoveOutCard } from '@/features/contracts/components/LandlordMoveOutCard'
import { ReturnedNoticeCard } from '@/features/contracts/components/ReturnedNoticeCard'
import {
  canRecordMoveOut,
  skipsMoveOutHandover,
  resolveContractViewerRole,
} from '@/features/contracts/components/contract-viewer'
import { useMoveOut } from '@/features/contracts/components/use-move-out'
import { ChangeRequestCards } from '@/features/contracts/components/ChangeRequestCards'
import { ContractGuideSheet } from '@/features/contracts/components/ContractGuideSheet'
import { ContractLockCard } from '@/features/contracts/components/ContractLockCard'
import { resolveDepositAgreementId } from '@/features/contracts/components/contract-detail-state'
import { shouldShowLockCard } from '@/features/contracts/components/contract-lock-state'
import { CONTRACT_HELP } from '@/features/contracts/lib/contract-help'
import { HelpTip } from '@/shared/ui/help-tip'
import { useChangeRequests } from '@/features/contracts/components/use-change-requests'
import { OccupantRequestCard } from '@/features/contracts/components/OccupantRequestCard'
import { useOccupantRequests } from '@/features/contracts/components/use-occupant-requests'
import { useContractTermination } from '@/features/contracts/components/use-contract-termination'
import { TerminationStatusCard } from '@/features/contracts/components/termination-status-card'
import { TerminationWizard } from '@/features/contracts/components/termination-wizard'
import { CompleteContractCard } from '@/features/contracts/components/CompleteContractCard'
import { CancelContractCard } from '@/features/contracts/components/CancelContractCard'
import { LedgerEvidenceList } from '@/features/contracts/components/LedgerEvidenceList'
import { MaintenanceSection } from '@/features/contracts/components/MaintenanceSection'
import { DisputeCard } from '@/features/contracts/components/DisputeCard'
import { ContractReviewCard } from '@/features/contracts/components/ContractReviewCard'
import { PublicServicePanel } from '@/features/contracts/components/public-service-panel'
import {
  confirmMobileHandover,
  reportMobileHandoverDiscrepancy,
  getMobileDepositAgreement,
  getMobilePaymentProviders,
  initMobileSettlement,
  type MobileDepositAgreement,
  updateMobileHandover,
} from '@/features/payments/api/payments-api'
import { DepositActionCard } from '@/features/payments/components/DepositActionCard'
import { preferredGateway } from '@/features/payments/components/gateway-choice'
import { HandoverCard } from '@/features/payments/components/HandoverCard'
import type { HandoverFormInput } from '@/features/payments/components/HandoverForm'
import { openGateway } from '@/features/payments/components/open-gateway'
import { RentPaymentsCard } from '@/features/payments/components/RentPaymentsCard'
import { usePaymentReturn } from '@/features/payments/components/use-payment-return'
import { SettlementCard } from '@/features/payments/components/SettlementCard'

export function ContractDetailScreen({
  contractId,
}: {
  contractId: string
}): React.ReactElement {
  const { user } = useApp()
  const [view, setView] = useState<MobileContractView | null>(null)
  const [contract, setContract] = useState<MobileContract | null>(null)
  const [depositAgreement, setDepositAgreement] =
    useState<MobileDepositAgreement | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const [actionBusy, setActionBusy] = useState(false)

  const loadDepositAgreement = async (
    nextView: MobileContractView | null,
    nextContract: MobileContract | null
  ): Promise<void> => {
    const depositAgreementId = resolveDepositAgreementId(nextView, nextContract)
    if (!depositAgreementId) {
      setDepositAgreement(null)
      return
    }
    try {
      setDepositAgreement(await getMobileDepositAgreement(depositAgreementId))
    } catch {
      // Giữ nguyên trạng thái cọc đã tải trước đó nếu lần tải lại này lỗi.
    }
  }

  useEffect(() => {
    let active = true
    void Promise.all([
      getMobileContractView(contractId),
      getMobileContract(contractId),
    ])
      .then(([nextView, nextContract]) => {
        if (active) {
          setView(nextView)
          setContract(nextContract)
          void loadDepositAgreement(nextView, nextContract)
        }
      })
      .catch((): void => {
        if (active) setError('Không thể tải hợp đồng. Vui lòng thử lại.')
      })
    return (): void => {
      active = false
    }
  }, [contractId])

  const signerRole = resolveContractViewerRole(contract, user.id)
  const settlement = view?.settlement ?? null
  const moveOut = useMoveOut(signerRole ? contractId : null)

  const reload = useCallback(async (): Promise<void> => {
    const [nextView, nextContract] = await Promise.all([
      getMobileContractView(contractId),
      getMobileContract(contractId),
    ])
    setView(nextView)
    setContract(nextContract)
    await loadDepositAgreement(nextView, nextContract)
  }, [contractId])

  useFocusEffect(
    useCallback(() => {
      void reload().catch(() => undefined)
      setRefreshKey(key => key + 1)
    }, [reload])
  )

  usePaymentReturn(() => {
    void reload().catch(() => undefined)
    setRefreshKey(key => key + 1)
  })

  const changeRequests = useChangeRequests(contractId, () => {
    void reload().catch(() => undefined)
  })

  const occupantRequests = useOccupantRequests(
    signerRole === 'tenant' ? contractId : null,
    () => void reload().catch(() => undefined)
  )

  const [showTerminationWizard, setShowTerminationWizard] = useState(false)
  const termination = useContractTermination(contractId, () => {
    void reload().catch(() => undefined)
  })

  // Đổi khóa để các thẻ tự tải dữ liệu riêng (ký, tiền thuê) tải lại từ đầu.
  const [refreshKey, setRefreshKey] = useState(0)
  const handleRefresh = async (): Promise<void> => {
    setError(null)
    setRefreshKey(key => key + 1)
    const results = await Promise.allSettled([
      reload(),
      changeRequests.reload(),
      occupantRequests.reload(),
      moveOut.reload(),
      termination.reload(),
    ])
    const failed = results.find(result => result.status === 'rejected')
    if (failed?.status === 'rejected') {
      setError('Không thể tải lại hợp đồng. Vui lòng thử lại.')
    }
  }
  const refreshControl = usePullRefresh(handleRefresh)

  const handleSettlementPay = async (): Promise<void> => {
    const settlementId = settlement?.id
    if (!settlementId) return
    setActionBusy(true)
    setActionMessage(null)
    try {
      const provider = preferredGateway(await getMobilePaymentProviders())
      const intent = await initMobileSettlement(
        settlementId,
        provider ? { provider } : {}
      )
      setActionMessage('Đã mở trang thanh toán')
      await openGateway(intent)
      await reload()
    } catch (cause: unknown) {
      setActionMessage(
        cause instanceof Error
          ? cause.message
          : 'Chưa thể bắt đầu thanh toán. Vui lòng thử lại.'
      )
    } finally {
      setActionBusy(false)
    }
  }

  const handleRecordHandover = async (
    input: HandoverFormInput
  ): Promise<void> => {
    const settlementId = settlement?.id
    if (!settlementId) return
    setActionBusy(true)
    setActionMessage(null)
    try {
      await updateMobileHandover(settlementId, {
        handedOverAt: new Date().toISOString(),
        ...input,
      })
      setActionMessage('Đã ghi biên bản bàn giao; chờ bên thuê xác nhận.')
      await reload()
    } catch (cause: unknown) {
      setActionMessage(
        cause instanceof Error
          ? cause.message
          : 'Không thể ghi biên bản bàn giao.'
      )
    } finally {
      setActionBusy(false)
    }
  }

  const handleReportHandoverDiscrepancy = async (
    note: string
  ): Promise<void> => {
    if (!settlement?.id || !settlement.handover?.handoverHash) return
    setActionBusy(true)
    setActionMessage(null)
    try {
      await reportMobileHandoverDiscrepancy(
        settlement.id,
        settlement.handover.handoverHash,
        note
      )
      setActionMessage('Đã gửi phản hồi sai lệch; chờ chủ nhà sửa biên bản.')
      await reload()
    } catch (cause: unknown) {
      setActionMessage(
        cause instanceof Error
          ? cause.message
          : 'Không thể gửi phản hồi sai lệch.'
      )
    } finally {
      setActionBusy(false)
    }
  }

  const handleConfirmHandover = async (): Promise<void> => {
    if (!settlement?.id || !settlement.handover?.handoverHash || !signerRole)
      return
    setActionBusy(true)
    setActionMessage(null)
    try {
      await confirmMobileHandover(
        settlement.id,
        settlement.handover.handoverHash,
        signerRole
      )
      setActionMessage('Đã xác nhận biên bản bàn giao.')
      await reload()
    } catch (cause: unknown) {
      setActionMessage(
        cause instanceof Error
          ? cause.message
          : 'Không thể xác nhận biên bản bàn giao.'
      )
    } finally {
      setActionBusy(false)
    }
  }

  return (
    <Screen
      bottomPadding={40 + ASSISTANT_FAB_CLEARANCE}
      refreshControl={refreshControl}
      header={
        <View className="border-b border-border bg-bg px-5">
          <AppHeader
            title="Hợp đồng"
            showBack
            actions={<ContractGuideSheet variant="icon" />}
          />
        </View>
      }
    >
      {!view && !error ? (
        <View
          className="gap-3 pt-4"
          accessibilityLabel="Đang tải chi tiết hợp đồng"
        >
          <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-5 w-3/4" />
            <View className="flex-row gap-3">
              <Skeleton className="h-14 flex-1 rounded-xl" />
              <Skeleton className="h-14 flex-1 rounded-xl" />
            </View>
          </View>
          <View className="gap-2 rounded-2xl border border-border bg-surface p-4">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-2/3" />
          </View>
        </View>
      ) : null}
      {error ? (
        <View className="mt-4 gap-3 rounded-2xl border border-danger/30 bg-surface p-4">
          <Text className="text-xs text-danger-strong">{error}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void handleRefresh()}
            className="min-h-[44px] justify-center rounded-xl bg-primary p-3"
          >
            <Text className="text-center text-xs font-bold text-on-primary">
              Thử lại
            </Text>
          </Pressable>
        </View>
      ) : null}
      {view ? (
        <View
          className="gap-3"
          style={{ width: '100%', maxWidth: 720, alignSelf: 'center' }}
        >
          {contract ? <ContractSummaryCard contract={contract} /> : null}
          <NextActionCard
            flow={contract?.flow}
            {...(contract ? { contractStatus: contract.status } : {})}
          />
          {contract && contract.status !== 'cancelled' ? (
            <ContractProgressCard
              contract={contract}
              strategy={view.contract.executionPolicy.strategy}
            />
          ) : null}
          <ContractPartiesCard
            tenant={view.parties.tenant}
            landlord={view.parties.landlord}
            currentUserId={user.id}
          />
          {signerRole ? (
            <MobileContractTrustPanel
              key={`trust-${refreshKey}`}
              contractId={contractId}
              signerRole={signerRole}
              onSigned={() => void reload().catch(() => undefined)}
            />
          ) : null}
          {actionMessage ? (
            <Text className="text-xs text-info">{actionMessage}</Text>
          ) : null}
          {contract?.status === 'cancelled' ? null : (
            <ChangeRequestCards
              state={changeRequests}
              userId={user.id ?? ''}
              isParty={Boolean(signerRole)}
            />
          )}
          {signerRole && !moveOut.isLoading ? (
            <ReturnedNoticeCard
              role={signerRole}
              busy={moveOut.busy}
              error={moveOut.error}
              onReport={moveOut.actions.reportReturned}
              onReported={() => void reload().catch(() => undefined)}
              contractStatus={contract?.status}
              terminationRequestId={contract?.terminationRequestId}
              terminationEffectiveAt={contract?.terminationEffectiveAt}
              returnNotice={contract?.moveOutReturnNotice}
              hasHandover={Boolean(moveOut.handover)}
            />
          ) : null}
          {signerRole === 'tenant' && moveOut.stage !== 'not-started' ? (
            <MoveOutCards state={moveOut} />
          ) : null}
          {signerRole === 'landlord' ? (
            <LandlordMoveOutCard
              contractId={contractId}
              state={moveOut}
              depositAmount={contract?.deposit ?? 0}
              canRecord={canRecordMoveOut(
                signerRole,
                contract?.status,
                settlement
              )}
              skipsHandover={skipsMoveOutHandover(contract?.status, settlement)}
              moveInHandedOverAt={settlement?.handover?.handedOverAt ?? null}
            />
          ) : null}
          {depositAgreement ? (
            <DepositActionCard
              agreement={depositAgreement}
              onRefresh={setDepositAgreement}
              contractStatus={contract?.status ?? null}
              viewerRole={signerRole}
              flow={contract?.flow ?? null}
            />
          ) : null}
          {settlement && signerRole ? (
            <>
              <SettlementCard
                role={signerRole}
                settlement={settlement}
                busy={actionBusy}
                onPay={handleSettlementPay}
                onRefresh={() => void reload()}
              />
              <HandoverCard
                settlementId={settlement.id}
                role={signerRole}
                enabled={
                  contract?.status === 'active' ||
                  view.contract.executionPolicy.activationReady
                }
                handover={settlement.handover}
                busy={actionBusy}
                onRecord={handleRecordHandover}
                onConfirm={handleConfirmHandover}
                onReportDiscrepancy={note =>
                  void handleReportHandoverDiscrepancy(note)
                }
              />
            </>
          ) : null}
          {signerRole === 'tenant' &&
          (contract?.status === 'completed' ||
            (contract?.status === 'active' &&
              moveOut.stage !== 'not-started')) ? (
            <Text className="text-xs text-warning">
              Hợp đồng đã bàn giao trả nhà hoặc đã kết thúc nên không gửi thêm
              yêu cầu thêm người ở.
            </Text>
          ) : null}
          {signerRole === 'tenant' &&
          contract?.status === 'active' &&
          moveOut.stage === 'not-started' ? (
            <OccupantRequestCard
              state={occupantRequests}
              currentRent={contract.monthlyRent}
            />
          ) : null}
          {signerRole === 'tenant' && contract?.status === 'active' ? (
            <RentPaymentsCard
              key={`rent-${refreshKey}`}
              contractId={contractId}
            />
          ) : null}
          {signerRole &&
          ['active', 'terminated', 'completed'].includes(
            contract?.status ?? ''
          ) ? (
            <MaintenanceSection
              key={`maintenance-${refreshKey}`}
              contractId={contractId}
              role={signerRole}
              contractStatus={contract?.status}
            />
          ) : null}
          {signerRole === 'tenant' &&
          (contract?.status === 'completed' ||
            (contract?.status === 'terminated' &&
              moveOut.stage === 'closed')) ? (
            <ContractReviewCard contractId={contractId} />
          ) : null}
          {/* Chấm dứt hợp đồng */}
          {termination.openRequest ? (
            <TerminationStatusCard
              contractId={contractId}
              request={termination.openRequest}
              grounds={termination.grounds}
              currentUserId={user.id ?? undefined}
              userRole={signerRole ?? undefined}
              onAccept={termination.accept}
              onReject={termination.reject}
              onCancel={termination.cancel}
              onAcknowledge={termination.acknowledge}
              onObject={termination.objectTo}
              busy={termination.busy}
            />
          ) : contract?.status === 'active' &&
            signerRole &&
            moveOut.stage === 'closed' ? (
            <CompleteContractCard
              contractId={contractId}
              isLandlord={signerRole === 'landlord'}
              onCompleted={() => void handleRefresh()}
            />
          ) : (view?.actions?.canTerminate ?? contract?.status === 'active') &&
            signerRole ? (
            <View className="flex-row items-center gap-2">
              <Button
                variant="secondary"
                className="flex-1"
                onPress={() => setShowTerminationWizard(true)}
                accessibilityLabel="Chấm dứt hợp đồng"
                icon={
                  <Ionicons
                    name="exit-outline"
                    size={16}
                    color={themeColors.danger}
                  />
                }
              >
                Chấm dứt hợp đồng
              </Button>
              <HelpTip entry={CONTRACT_HELP.termination} />
            </View>
          ) : view?.actions?.canCancel && view.deposit?.agreementId ? (
            <CancelContractCard
              depositAgreementId={view.deposit.agreementId}
              onCancelled={() => void handleRefresh()}
            />
          ) : null}
          <TerminationWizard
            visible={showTerminationWizard}
            onClose={() => setShowTerminationWizard(false)}
            contractId={contractId}
            grounds={termination.grounds}
            depositRecorded={contract?.status === 'active'}
            noticeDays={
              contract && 'terminationNoticeDays' in contract
                ? Number(
                    (contract as unknown as Record<string, unknown>)
                      .terminationNoticeDays
                  ) || 30
                : 30
            }
            onSubmit={termination.create}
          />
          {shouldShowLockCard(view) ? (
            <ContractLockCard
              contractId={contractId}
              view={view}
              onLocked={() => void reload().catch(() => undefined)}
            />
          ) : null}
          <ContractDocumentCard document={view.document} />
          <ContractAmendmentsCard items={view.document.amendmentHistory} />
          <PublicServicePanel
            contractId={contractId}
            contractCode={view.contract.code}
          />
          {signerRole ? (
            <DisputeCard
              contractId={contractId}
              disputed={
                moveOut.stage === 'handover-disputed' ||
                moveOut.stage === 'statement-disputed'
              }
              canDownloadEvidence={
                Boolean(view?.actions?.canDownloadArtifact) &&
                Boolean(view?.parties?.tenant?.hasSigned) &&
                Boolean(view?.parties?.landlord?.hasSigned)
              }
            />
          ) : null}
          <LedgerEvidenceList
            networkMode={view.ledger.networkMode}
            entries={[
              {
                id: `${contractId}-ledger`,
                event: 'contract.ledger',
                status: view.ledger.status,
                txHash: view.ledger.txHash,
              },
            ]}
          />
        </View>
      ) : null}
    </Screen>
  )
}
