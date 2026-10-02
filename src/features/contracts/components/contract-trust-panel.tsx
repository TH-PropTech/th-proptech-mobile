import { useCallback, useEffect, useState, type ReactElement } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import {
  createMobileSmartCaSigningSession,
  getMobileContractView,
  pollMobileSmartCaSigningSession,
  type MobileContractParty,
  type MobileContractView,
  type MobileSmartCaSigningSession,
} from '../api/contracts-api'
import {
  canMobileSignerStartSigning,
  getMobileContractGatePresentation,
  getMobileSmartCaStatusPresentation,
} from './contract-trust-state'
import { SmartCaV2SignSheet } from './SmartCaV2SignSheet'

export interface MobileContractTrustPanelProps {
  contractId: string
  signerRole: 'tenant' | 'landlord'
  onDownloadPdf?: () => void
}

function displayDigest(hash: string): string {
  if (hash.length <= 24) return hash
  return `${hash.slice(0, 12)}…${hash.slice(-12)}`
}

function SignerEvidence({
  party,
}: {
  party: MobileContractParty
}): ReactElement {
  return (
    <View className="mt-2 rounded-xl border border-border bg-surface-muted p-3 gap-1">
      <View className="flex-row items-center gap-2">
        <Ionicons
          name={party.hasSigned ? 'checkmark-circle-outline' : 'time-outline'}
          size={16}
        />
        <Text className="font-bold text-xs text-fg">
          {party.role === 'tenant' ? 'Bên thuê' : 'Bên cho thuê'}
        </Text>
        <Text className="ml-auto text-[10px] text-muted">
          {party.hasSigned ? 'Đã ký' : 'Chưa ký'}
        </Text>
      </View>
      {party.hasSigned && party.providerTransactionId ? (
        <>
          <Text className="font-mono text-[10px] text-muted">
            SmartCA transaction: {party.providerTransactionId}
          </Text>
          {party.certificateSerial ? (
            <Text className="font-mono text-[10px] text-muted">
              Certificate serial: {party.certificateSerial}
            </Text>
          ) : null}
        </>
      ) : (
        <Text className="text-[10px] text-muted">
          Chờ đúng participant xác nhận chữ ký số.
        </Text>
      )}
    </View>
  )
}

export function MobileContractTrustPanel({
  contractId,
  signerRole,
  onDownloadPdf,
}: MobileContractTrustPanelProps): ReactElement {
  const [view, setView] = useState<MobileContractView | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [session, setSession] = useState<MobileSmartCaSigningSession | null>(
    null
  )
  const [sessionLoading, setSessionLoading] = useState(false)
  const [sessionError, setSessionError] = useState<string | null>(null)
  const [showV2Sheet, setShowV2Sheet] = useState(false)

  const loadView = useCallback(async (): Promise<void> => {
    setLoading(true)
    setError(null)
    try {
      setView(await getMobileContractView(contractId))
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : 'Không tải được hợp đồng.'
      )
    } finally {
      setLoading(false)
    }
  }, [contractId])

  useEffect(() => {
    void loadView()
  }, [loadView])

  const startSmartCa = async (): Promise<void> => {
    setSessionLoading(true)
    setSessionError(null)
    try {
      setSession(await createMobileSmartCaSigningSession(contractId))
    } catch (cause: unknown) {
      setSessionError(
        cause instanceof Error
          ? cause.message
          : 'VNPT SmartCA đang tạm thời không khả dụng.'
      )
    } finally {
      setSessionLoading(false)
    }
  }

  const pollSmartCa = async (): Promise<void> => {
    if (!session?.id) {
      await startSmartCa()
      return
    }
    setSessionLoading(true)
    setSessionError(null)
    try {
      setSession(await pollMobileSmartCaSigningSession(contractId, session.id))
    } catch (cause: unknown) {
      setSessionError(
        cause instanceof Error
          ? cause.message
          : 'Không thể kiểm tra lại trạng thái SmartCA.'
      )
    } finally {
      setSessionLoading(false)
    }
  }

  const handleReload = (): void => {
    void loadView()
  }

  const handleStartSmartCa = (): void => {
    void startSmartCa()
  }

  const handleSessionAction = (): void => {
    if (sessionStatus?.retryable) {
      void startSmartCa()
    } else if (session) {
      void pollSmartCa()
    } else {
      void startSmartCa()
    }
  }

  if (loading && !view) {
    return (
      <View
        accessibilityRole="progressbar"
        className="rounded-2xl bg-surface p-5 items-center gap-2"
      >
        <ActivityIndicator />
        <Text className="text-xs text-muted">
          Đang tải bản hợp đồng đã khóa...
        </Text>
      </View>
    )
  }

  if (error && !view) {
    return (
      <View
        className="rounded-2xl border border-danger/30 bg-surface p-5 gap-3"
        accessibilityRole="alert"
      >
        <Text className="font-bold text-sm text-fg">
          Không tải được hợp đồng
        </Text>
        <Text className="text-xs text-muted">{error}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Thử lại tải hợp đồng"
          onPress={handleReload}
          className="rounded-xl bg-primary py-3 items-center"
        >
          <Text className="font-bold text-xs text-white">Thử lại</Text>
        </Pressable>
      </View>
    )
  }

  if (!view) {
    return (
      <View
        className="rounded-2xl border border-border bg-surface p-5"
        accessibilityRole="text"
      >
        <Text className="text-xs text-muted">
          Chưa có dữ liệu hợp đồng để hiển thị.
        </Text>
      </View>
    )
  }

  const artifact = view.document.canonicalArtifact
  const signer = view.parties[signerRole]
  const canSign = canMobileSignerStartSigning(view, signerRole)
  const sessionStatus = session
    ? getMobileSmartCaStatusPresentation(session.status)
    : null
  const contractGate = getMobileContractGatePresentation(
    view.contract.status,
    view.executionPolicy
  )

  return (
    <View className="gap-3">
      <View className="rounded-2xl border border-border bg-surface p-4 gap-3">
        <View className="flex-row items-center gap-2">
          <Ionicons name="document-text-outline" size={18} />
          <Text className="font-display font-bold text-sm text-fg flex-1">
            Hợp đồng canonical · {view.contract.code}
          </Text>
        </View>
        {artifact ? (
          <View className="rounded-xl border border-primary/30 bg-primary-soft p-3 gap-1">
            <Text className="font-bold text-xs text-fg">
              Canonical PDF artifact
            </Text>
            <Text className="text-[10px] text-muted">
              Revision {artifact.revision} · {artifact.templateKey}@
              {artifact.templateVersion}
            </Text>
            <Text selectable className="font-mono text-[10px] text-fg">
              Artifact: {artifact.artifactId}
            </Text>
            <Text selectable className="font-mono text-[10px] text-fg">
              SHA-256: {displayDigest(artifact.artifactHash)}
            </Text>
          </View>
        ) : (
          <Text className="rounded-xl border border-warning/30 bg-surface-muted p-3 text-xs text-fg">
            Canonical PDF chưa sẵn sàng; chưa thể khởi tạo SmartCA.
          </Text>
        )}
        {onDownloadPdf && view.actions.canDownloadArtifact ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tải hợp đồng PDF canonical"
            onPress={onDownloadPdf}
            className="rounded-xl border border-border py-3 flex-row items-center justify-center gap-2"
          >
            <Ionicons name="download-outline" size={16} />
            <Text className="font-bold text-xs text-fg">Tải PDF canonical</Text>
          </Pressable>
        ) : null}
      </View>

      <View className="rounded-2xl border border-border bg-surface p-4 gap-1">
        <Text className="font-bold text-sm text-fg">Trạng thái hai bên</Text>
        <SignerEvidence party={view.parties.tenant} />
        <SignerEvidence party={view.parties.landlord} />
      </View>

      <View
        className="rounded-2xl border border-border bg-surface p-4 gap-2"
        accessibilityLabel="Trạng thái policy và hiệu lực hợp đồng"
      >
        <View className="flex-row items-center gap-2">
          <Ionicons name={contractGate.icon} size={18} />
          <Text className="flex-1 font-bold text-sm text-fg">
            {contractGate.label}
          </Text>
        </View>
        <Text className="text-xs text-muted">{contractGate.guidance}</Text>
        <Text className="text-[10px] text-muted">
          Policy:{' '}
          {view.executionPolicy.strategy === 'DEPOSIT_FIRST'
            ? 'Cọc trước, ký sau'
            : 'Ký trước, cọc sau'}{' '}
          · phiên bản {view.executionPolicy.version} · Cọc:{' '}
          {view.executionPolicy.depositConfirmed
            ? 'đã xác nhận'
            : 'chưa xác nhận'}
        </Text>
      </View>

      <View className="rounded-2xl border border-border bg-surface p-4 gap-3">
        <View className="flex-row items-center gap-2">
          <Ionicons name="shield-checkmark-outline" size={18} />
          <Text className="font-bold text-sm text-fg">VNPT SmartCA</Text>
        </View>
        <Text className="text-xs text-muted">
          OTP/eKYC chỉ hỗ trợ xác thực; không được dùng để gắn nhãn chữ ký
          SmartCA.
        </Text>
        {session && sessionStatus ? (
          <View
            className="rounded-xl border border-border bg-surface-muted p-3 gap-1"
            accessibilityRole={sessionStatus.retryable ? 'alert' : 'text'}
            accessibilityLiveRegion="polite"
          >
            <View className="flex-row items-center gap-2">
              <Ionicons name={sessionStatus.icon} size={17} />
              <Text className="font-bold text-xs text-fg">
                {sessionStatus.label}
              </Text>
            </View>
            <Text className="text-[10px] text-muted">
              {sessionStatus.guidance}
            </Text>
            <Text selectable className="font-mono text-[10px] text-muted">
              Transaction: {session.providerTransactionId}
            </Text>
          </View>
        ) : null}
        {sessionError ? (
          <View
            accessibilityRole="alert"
            className="rounded-xl border border-danger/30 bg-surface-muted p-3"
          >
            <Text className="text-xs text-danger">
              Không thể kết nối VNPT SmartCA: {sessionError}. Hãy thử lại, không
              chuyển sang OTP.
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Mở lại phiên ký VNPT SmartCA"
              onPress={handleStartSmartCa}
              disabled={sessionLoading}
              className="mt-2 self-start rounded-lg border border-danger/30 px-3 py-2"
            >
              <Text className="font-bold text-[10px] text-danger">
                Thử lại SmartCA
              </Text>
            </Pressable>
          </View>
        ) : null}
        {artifact && canSign ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                sessionStatus?.retryable
                  ? 'Mở lại phiên ký VNPT SmartCA'
                  : 'Mở phiên ký VNPT SmartCA'
              }
              disabled={sessionLoading}
              onPress={handleSessionAction}
              className="rounded-xl bg-primary py-3 flex-row items-center justify-center gap-2 disabled:opacity-50"
            >
              {sessionLoading ? (
                <ActivityIndicator />
              ) : (
                <Ionicons name="create-outline" size={16} />
              )}
              <Text className="font-bold text-xs text-white">
                {sessionStatus?.retryable
                  ? 'Mở lại phiên ký'
                  : session
                    ? 'Kiểm tra trạng thái'
                    : 'Mở phiên ký VNPT SmartCA'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowV2Sheet(true)}
              className="rounded-xl border border-border py-3 items-center"
            >
              <Text className="font-bold text-xs text-fg">Ký SmartCA v2</Text>
            </Pressable>
          </>
        ) : (
          <Text className="text-xs text-muted">
            {signer.hasSigned
              ? 'Bạn đã có bằng chứng chữ ký; chờ phía còn lại hoàn tất.'
              : view.access?.canSign === false
                ? 'Tài khoản hiện tại không được ủy quyền ký hợp đồng này.'
                : (view.actions.signingEligibility.message ??
                  'Chưa đủ điều kiện ký.')}
          </Text>
        )}
      </View>

      <SmartCaV2SignSheet
        contractId={contractId}
        visible={showV2Sheet}
        onClose={() => setShowV2Sheet(false)}
        onSigned={() => {
          setShowV2Sheet(false)
          void loadView()
        }}
      />

      <View className="rounded-2xl border border-border bg-surface-muted p-4 flex-row items-center gap-2">
        <Ionicons name="link-outline" size={16} />
        <Text className="flex-1 text-[10px] text-muted">
          Ledger:{' '}
          {view.ledger.networkMode === 'fabric' ? 'Fabric' : 'simulation'} ·{' '}
          {view.ledger.status}
        </Text>
      </View>
    </View>
  )
}
