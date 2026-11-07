import { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { router } from 'expo-router'
import { useApp } from '@/hooks/use-app'
import { Screen } from '@/shared/ui/screen'
import {
  getMobileContract,
  getMobileContractView,
  type MobileContract,
  type MobileContractView,
} from '@/features/contracts/api/contracts-api'
import { displayOrNotUpdated } from '@/features/contracts/lib/contract-labels'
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
import {
  canRecordMoveOut,
  resolveContractViewerRole,
} from '@/features/contracts/components/contract-viewer'
import { useMoveOut } from '@/features/contracts/components/use-move-out'
import { ChangeRequestCards } from '@/features/contracts/components/ChangeRequestCards'
import { useChangeRequests } from '@/features/contracts/components/use-change-requests'
import { OccupantRequestCard } from '@/features/contracts/components/OccupantRequestCard'
import { useOccupantRequests } from '@/features/contracts/components/use-occupant-requests'
import { EvidencePackageButton } from '@/features/contracts/components/EvidencePackageButton'
import { LedgerEvidenceList } from '@/features/contracts/components/LedgerEvidenceList'
import { PublicServicePanel } from '@/features/contracts/components/public-service-panel'
import {
  confirmMobileHandover,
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
    nextContract: MobileContract | null
  ): Promise<void> => {
    const depositAgreementId = nextContract?.depositDetails?.id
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
          void loadDepositAgreement(nextContract)
        }
      })
      .catch((cause: unknown): void => {
        if (active)
          setError(
            cause instanceof Error ? cause.message : 'Không tải được hợp đồng.'
          )
      })
    return (): void => {
      active = false
    }
  }, [contractId])

  const signerRole = resolveContractViewerRole(contract, user.id)
  const settlement = view?.settlement ?? null
  const moveOut = useMoveOut(signerRole ? contractId : null)

  const reload = async (): Promise<void> => {
    const [nextView, nextContract] = await Promise.all([
      getMobileContractView(contractId),
      getMobileContract(contractId),
    ])
    setView(nextView)
    setContract(nextContract)
    await loadDepositAgreement(nextContract)
  }

  usePaymentReturn(() => {
    void reload().catch(() => undefined)
  })

  const changeRequests = useChangeRequests(contractId, () => {
    void reload().catch(() => undefined)
  })

  const occupantRequests = useOccupantRequests(
    signerRole === 'tenant' ? contractId : null,
    () => void reload().catch(() => undefined)
  )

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
      setActionMessage(`Đã tạo phiên thanh toán ${intent.txRef}`)
      await openGateway(intent)
      await reload()
    } catch (cause: unknown) {
      setActionMessage(
        cause instanceof Error
          ? cause.message
          : 'Không thể tạo phiên thanh toán.'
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

  const handleConfirmHandover = async (): Promise<void> => {
    if (!settlement?.id || !settlement.handover?.handoverHash) return
    setActionBusy(true)
    setActionMessage(null)
    try {
      await confirmMobileHandover(
        settlement.id,
        settlement.handover.handoverHash,
        'tenant'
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
    <Screen>
      <Text
        accessibilityRole="header"
        className="py-3 font-display text-xl text-fg"
      >
        {contract ? displayOrNotUpdated(contract.propertyTitle) : 'Hợp đồng'}
      </Text>
      <Pressable onPress={() => router.back()}>
        <Text className="text-xs font-semibold text-primary">Quay lại</Text>
      </Pressable>
      {!view && !error ? (
        <ActivityIndicator accessibilityLabel="Đang tải" />
      ) : null}
      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
      {view ? (
        <View
          className="gap-3"
          style={{ width: '100%', maxWidth: 720, alignSelf: 'center' }}
        >
          {contract ? <ContractSummaryCard contract={contract} /> : null}
          <NextActionCard flow={contract?.flow} />
          {contract ? (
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
              contractId={contractId}
              signerRole={signerRole}
              onSigned={() => void reload().catch(() => undefined)}
            />
          ) : null}
          {actionMessage ? (
            <Text className="text-xs text-info">{actionMessage}</Text>
          ) : null}
          <ChangeRequestCards state={changeRequests} userId={user.id ?? ''} />
          {signerRole === 'tenant' && moveOut.stage !== 'not-started' ? (
            <MoveOutCards state={moveOut} />
          ) : null}
          {signerRole === 'landlord' ? (
            <LandlordMoveOutCard
              contractId={contractId}
              state={moveOut}
              canRecord={canRecordMoveOut(
                signerRole,
                contract?.status,
                settlement
              )}
            />
          ) : null}
          {depositAgreement ? (
            <DepositActionCard
              agreement={depositAgreement}
              onRefresh={setDepositAgreement}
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
                role={signerRole}
                enabled={
                  contract?.status === 'active' ||
                  view.contract.executionPolicy.activationReady
                }
                handover={settlement.handover}
                busy={actionBusy}
                onRecord={handleRecordHandover}
                onConfirm={handleConfirmHandover}
              />
            </>
          ) : null}
          {signerRole === 'tenant' && contract?.status === 'active' ? (
            <OccupantRequestCard
              state={occupantRequests}
              currentRent={contract.monthlyRent}
            />
          ) : null}
          {signerRole === 'tenant' && contract?.status === 'active' ? (
            <RentPaymentsCard contractId={contractId} />
          ) : null}
          <ContractDocumentCard document={view.document} />
          <ContractAmendmentsCard items={view.document.amendmentHistory} />
          <PublicServicePanel
            contractId={contractId}
            contractCode={view.contract.code}
          />
          <EvidencePackageButton contractId={contractId} />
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
