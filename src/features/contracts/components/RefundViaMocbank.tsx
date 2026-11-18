import { useEffect, useState } from 'react'
import { Linking, Text, View } from 'react-native'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'
import { ApiClientError } from '@/shared/api/api-client'
import { formatCurrency } from '@/shared/lib/format'
import { initMobileDepositRefund } from '@/features/payments/api/payments-api'
import {
  getMobileWallet,
  linkMobileWallet,
  type MobileWallet,
} from '@/features/wallet/api/wallet-api'

const ERROR_MESSAGES: Record<string, string> = {
  TENANT_WALLET_NOT_LINKED:
    'Khách thuê chưa liên kết Ví Mộc. Hãy nhắc khách liên kết Ví Mộc rồi hoàn cọc lại.',
  STATEMENT_REFUND_COMPLETE: 'Cọc đã được hoàn đủ.',
  ACCOUNT_NUMBER_INVALID: 'Số tài khoản Ví Mộc gồm 12 chữ số.',
}

/** Mã lỗi của backend đổi thành câu tiếng Việt; mã lạ dùng câu dự phòng. */
export function refundErrorMessage(cause: unknown, fallback: string): string {
  const code = cause instanceof ApiClientError ? cause.body?.code : undefined
  return (code && ERROR_MESSAGES[code]) || fallback
}

/** Chủ nhà hoàn phần cọc còn lại qua Ví Mộc: mở cổng, tiền đi thẳng tới ví của khách. */
export function LandlordRefundViaMocbank({
  contractId,
  remaining,
}: {
  contractId: string
  remaining: number
}): React.ReactElement {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const pay = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      const init = await initMobileDepositRefund(contractId)
      await Linking.openURL(init.deepLink)
    } catch (cause: unknown) {
      setError(
        refundErrorMessage(cause, 'Không mở được cổng Ví Mộc. Hãy thử lại.')
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <View className="gap-2">
      <Button loading={busy} disabled={busy} onPress={() => void pay()}>
        {`Hoàn ${formatCurrency(remaining)} qua Ví Mộc`}
      </Button>
      <Text className="text-xs text-muted">
        Tiền chuyển thẳng từ ví của bạn sang Ví Mộc của khách thuê. Cổng thanh
        toán xác nhận xong thì khoản hoàn được ghi tự động.
      </Text>
      {error ? (
        <Text accessibilityRole="alert" className="text-xs text-danger">
          {error}
        </Text>
      ) : null}
    </View>
  )
}

/** Khách thuê liên kết Ví Mộc để chủ nhà hoàn cọc thẳng vào ví. */
export function TenantRefundWallet(): React.ReactElement | null {
  const [wallet, setWallet] = useState<MobileWallet | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [accountNumber, setAccountNumber] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    getMobileWallet()
      .then(value => {
        if (alive) setWallet(value)
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setLoaded(true)
      })
    return (): void => {
      alive = false
    }
  }, [])

  if (!loaded) return null
  if (wallet?.status === 'linked') {
    return (
      <Text className="text-xs text-muted">
        Ví Mộc nhận hoàn cọc: {wallet.accountNumberMasked}
      </Text>
    )
  }

  const link = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      setWallet(await linkMobileWallet({ accountNumber: accountNumber.trim() }))
    } catch (cause: unknown) {
      setError(refundErrorMessage(cause, 'Không liên kết được Ví Mộc.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <View className="gap-2">
      <TextField
        label="Ví Mộc nhận hoàn cọc (12 chữ số)"
        keyboardType="number-pad"
        maxLength={12}
        value={accountNumber}
        onChangeText={setAccountNumber}
        error={error ?? undefined}
      />
      <Button
        variant="secondary"
        loading={busy}
        disabled={busy || !/^\d{12}$/.test(accountNumber.trim())}
        onPress={() => void link()}
      >
        Liên kết Ví Mộc
      </Button>
    </View>
  )
}
