import { useCallback, useEffect, useState, type ReactElement } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import {
  getMobileContractView,
  type MobileContractParty,
  type MobileContractView,
} from '../api/contracts-api'
import {
  canMobileSignerStartSigning,
  getMobileContractGatePresentation,
} from './contract-trust-state'
import { SmartCaSignSheet } from './smartca-sign-sheet'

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
  const [showSmartCaSheet, setShowSmartCaSheet] = useState(false)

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

  const handleReload = (): void => {
    void loadView()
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
        {artifact && canSign ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mở ký VNPT SmartCA"
            onPress={() => setShowSmartCaSheet(true)}
            className="rounded-xl bg-primary py-3 flex-row items-center justify-center gap-2"
          >
            <Ionicons name="create-outline" size={16} />
            <Text className="font-bold text-xs text-primary-foreground">
              Ký bằng VNPT SmartCA
            </Text>
          </Pressable>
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

      <SmartCaSignSheet
        contractId={contractId}
        visible={showSmartCaSheet}
        onClose={() => setShowSmartCaSheet(false)}
        onSigned={() => {
          setShowSmartCaSheet(false)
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
