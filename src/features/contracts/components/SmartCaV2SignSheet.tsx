import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native'
import {
  createMobileSmartCaSigningSession,
  getMobileSmartCaCertificates,
  type MobileSmartCaCertificate,
  type MobileSmartCaSigningSession,
} from '../api/contracts-api'
import {
  createSmartCaIdempotencyKey,
  resolvePostSubmitState,
} from './smartca-sign-state'

export interface SmartCaV2SignSheetProps {
  contractId: string
  visible: boolean
  onClose: () => void
  onSigned?: () => void
}

export function SmartCaV2SignSheet({
  contractId,
  visible,
  onClose,
  onSigned,
}: SmartCaV2SignSheetProps): React.ReactElement | null {
  const [certificates, setCertificates] = useState<MobileSmartCaCertificate[]>(
    []
  )
  const [certificateSerial, setCertificateSerial] = useState('')
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [idempotencyKey, setIdempotencyKey] = useState(
    createSmartCaIdempotencyKey
  )
  const [session, setSession] = useState<MobileSmartCaSigningSession | null>(
    null
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!visible) return
    void getMobileSmartCaCertificates(contractId)
      .then((result): void => {
        setCertificates(result.certificates)
        setCertificateSerial(result.certificates[0]?.serialNumber ?? '')
      })
      .catch(cause =>
        setError(
          cause instanceof Error ? cause.message : 'Không tải được chứng thư.'
        )
      )
  }, [contractId, visible])

  useEffect(() => {
    return (): void => {
      setPassword('')
      setOtp('')
    }
  }, [])

  if (!visible) return null

  const submit = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    let resultStatus: MobileSmartCaSigningSession['status'] | null = null
    try {
      const input = {
        idempotencyKey,
        smartCaPassword: password,
        smartCaOtp: otp,
        ...(certificateSerial ? { certificateSerial } : {}),
      }
      const next = await createMobileSmartCaSigningSession(contractId, input)
      setSession(next)
      resultStatus = next.status
      if (next.status === 'signed') onSigned?.()
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : 'Không thể ký SmartCA.')
    } finally {
      const next = resolvePostSubmitState(resultStatus, idempotencyKey)
      setPassword(next.password)
      setOtp(next.otp)
      setIdempotencyKey(next.idempotencyKey)
      setBusy(false)
    }
  }

  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
      <Text className="text-base font-bold text-fg">Ký SmartCA</Text>
      {certificates.length > 0 ? (
        <View className="gap-2">
          {certificates.map(certificate => (
            <Pressable
              key={certificate.serialNumber}
              onPress={() => setCertificateSerial(certificate.serialNumber)}
              className="rounded-xl border border-border p-3"
            >
              <Text className="text-xs font-semibold text-fg">
                {certificate.serialNumber}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <TextInput
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        placeholder="Mật khẩu SmartCA"
        className="rounded-xl border border-border p-3 text-sm text-fg"
      />
      <TextInput
        value={otp}
        onChangeText={setOtp}
        secureTextEntry
        placeholder="OTP SmartCA"
        className="rounded-xl border border-border p-3 text-sm text-fg"
      />
      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
      {session ? (
        <Text className="text-xs text-muted">Trạng thái: {session.status}</Text>
      ) : null}
      <Pressable
        disabled={busy}
        onPress={() => void submit()}
        className="rounded-xl bg-primary p-3 disabled:opacity-50"
      >
        {busy ? (
          <ActivityIndicator color="#FFFDF9" />
        ) : (
          <Text className="text-center text-xs font-bold text-white">
            Xác nhận ký
          </Text>
        )}
      </Pressable>
      <Pressable onPress={onClose}>
        <Text className="text-center text-xs text-muted">Đóng</Text>
      </Pressable>
    </View>
  )
}
