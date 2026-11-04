import { useState } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { testSignMobileContract } from '../api/contracts-api'
import { NO_RESPONSE_MESSAGE } from '../lib/smartca-v2-error'
import { SigningOutcomeCard, type SigningOutcome } from './signing-outcome-card'
import { SmartCaSignSheet } from './smartca-sign-sheet'
import { SmartCaV2SignSheet } from './smartca-v2-sign-sheet'
import {
  MOBILE_UNSUPPORTED_METHODS,
  useSigningMethods,
} from './use-signing-methods'

export interface SigningMethodsSheetProps {
  contractId: string
  visible: boolean
  onClose: () => void
  onSigned?: () => void
}

/** Chọn phương thức ký theo cấu hình backend: SmartCA v1, SmartCA v2, ký dev. */
export function SigningMethodsSheet({
  contractId,
  visible,
  onClose,
  onSigned,
}: SigningMethodsSheetProps): React.ReactElement | null {
  const state = useSigningMethods(contractId, visible)
  const [devSigning, setDevSigning] = useState(false)
  const [devError, setDevError] = useState<string | null>(null)
  const [consented, setConsented] = useState(false)
  const [outcome, setOutcome] = useState<SigningOutcome | null>(null)
  // Remounts the signing form on retry so it starts clean.
  const [formKey, setFormKey] = useState(0)
  if (!visible) return null

  const handleFailed = (reason: string): void =>
    setOutcome({
      status: 'failure',
      reason,
      unknown: reason === NO_RESPONSE_MESSAGE,
    })

  if (outcome) {
    // A recorded (or possibly recorded) signature must reload the contract behind this sheet.
    const reload = outcome.status === 'success' || outcome.unknown
    return (
      <SigningOutcomeCard
        outcome={outcome}
        onDone={() => {
          setOutcome(null)
          if (reload && onSigned) onSigned()
          else onClose()
        }}
        onRetry={() => {
          setOutcome(null)
          setFormKey(current => current + 1)
        }}
      />
    )
  }

  const devSign = async (): Promise<void> => {
    setDevSigning(true)
    setDevError(null)
    try {
      await testSignMobileContract(contractId)
      setOutcome({ status: 'success' })
    } catch (cause: unknown) {
      setDevError(
        cause instanceof Error ? cause.message : 'Không thể ký ở chế độ test.'
      )
    } finally {
      setDevSigning(false)
    }
  }

  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
      <View className="flex-row items-center gap-2">
        <Ionicons name="shield-checkmark-outline" size={18} />
        <Text className="text-base font-bold text-fg">Chọn phương thức ký</Text>
      </View>

      {state.loading ? <ActivityIndicator /> : null}
      {state.error ? (
        <View className="gap-1">
          <Text className="text-xs text-danger">{state.error}</Text>
          <Pressable
            accessibilityLabel="Tải lại phương thức ký"
            onPress={state.reload}
          >
            <Text className="text-xs font-bold text-primary">Thử lại</Text>
          </Pressable>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel="Xác nhận đồng thuận"
        accessibilityState={{ checked: consented }}
        onPress={() => setConsented(value => !value)}
        className="flex-row items-start gap-2"
      >
        <Ionicons name={consented ? 'checkbox' : 'square-outline'} size={18} />
        <Text className="flex-1 text-xs text-fg">
          Tôi xác nhận đã đọc, hiểu rõ toàn bộ nội dung hợp đồng và đồng ý ký
          xác nhận điện tử.
        </Text>
      </Pressable>

      <View accessibilityRole="radiogroup" className="gap-2">
        {state.methods
          .filter(
            method =>
              method.id !== 'dev_sign' ||
              (typeof __DEV__ !== 'undefined' && __DEV__)
          )
          .map(method => {
            const unsupported = MOBILE_UNSUPPORTED_METHODS.includes(method.id)
            const disabled = !method.available || unsupported
            const checked = state.selected === method.id
            return (
              <Pressable
                key={method.id}
                accessibilityRole="radio"
                accessibilityLabel={method.label}
                accessibilityState={{ checked, disabled }}
                disabled={disabled}
                onPress={() => state.select(method.id)}
                className={`rounded-xl border p-3 ${
                  checked ? 'border-primary bg-primary-soft' : 'border-border'
                } ${disabled ? 'opacity-50' : ''}`}
              >
                <Text className="text-xs font-bold text-fg">
                  {method.label}
                </Text>
                <Text className="text-[11px] text-muted">
                  {method.description}
                </Text>
                {unsupported ? (
                  <Text className="text-[11px] text-warning">
                    Chỉ hỗ trợ trên web.
                  </Text>
                ) : !method.available && method.reason ? (
                  <Text className="text-[11px] text-warning">
                    Chưa dùng được: {method.reason}
                  </Text>
                ) : null}
              </Pressable>
            )
          })}
      </View>

      {state.selected === 'smartca_v1' ? (
        <SmartCaSignSheet
          key={formKey}
          contractId={contractId}
          visible
          disabled={!consented}
          onClose={onClose}
          onSigned={() => setOutcome({ status: 'success' })}
          onFailed={handleFailed}
        />
      ) : null}
      {state.selected === 'smartca_v2' ? (
        <SmartCaV2SignSheet
          key={formKey}
          contractId={contractId}
          visible
          disabled={!consented}
          onClose={onClose}
          onSigned={() => setOutcome({ status: 'success' })}
          onFailed={handleFailed}
        />
      ) : null}
      {state.selected === 'dev_sign' &&
      typeof __DEV__ !== 'undefined' &&
      __DEV__ ? (
        <View className="gap-2 rounded-xl border border-dashed border-warning p-3">
          <Text className="text-xs text-muted">
            Chế độ test: bỏ qua SmartCA, chỉ ghi nhận bạn đã ký. Không phải chữ
            ký số có chứng thư.
          </Text>
          {devError ? (
            <Text className="text-xs text-danger">{devError}</Text>
          ) : null}
          <Pressable
            accessibilityLabel="Xác nhận ký (chế độ test)"
            disabled={!consented || devSigning}
            onPress={() => void devSign()}
            className="rounded-xl border border-warning p-3 disabled:opacity-50"
          >
            {devSigning ? (
              <ActivityIndicator />
            ) : (
              <Text className="text-center text-xs font-bold text-fg">
                Xác nhận ký (chế độ test)
              </Text>
            )}
          </Pressable>
        </View>
      ) : null}

      {state.selected !== 'smartca_v1' && state.selected !== 'smartca_v2' ? (
        <Pressable accessibilityLabel="Đóng ký" onPress={onClose}>
          <Text className="text-center text-xs text-muted">Đóng</Text>
        </Pressable>
      ) : null}
    </View>
  )
}
