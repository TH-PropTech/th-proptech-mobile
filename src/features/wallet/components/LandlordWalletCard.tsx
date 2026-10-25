import React, { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { TextField } from '@/shared/ui/text-field'
import {
  getMobileWallet,
  getMobileWalletTransactions,
  linkMobileWallet,
  type MobileWallet,
  type MobileWalletStatementItem,
} from '../api/wallet-api'
import { describeWalletError, formatVnd } from '../wallet-errors'

const MOCBANK_ACCOUNT_PATTERN = /^\d{12}$/

const TYPE_LABEL: Record<MobileWalletStatementItem['type'], string> = {
  payout: 'Nhận tiền thuê',
  'platform-fee': 'Trả phí sàn',
}

function LinkForm({
  onLinked,
}: {
  onLinked: (wallet: MobileWallet) => void
}): React.ReactElement {
  const [accountNumber, setAccountNumber] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const digits = accountNumber.replace(/\s+/g, '')
  const numberError =
    digits.length > 0 && !MOCBANK_ACCOUNT_PATTERN.test(digits)
      ? 'Số tài khoản Ví Mộc gồm đúng 12 chữ số.'
      : undefined
  const canSubmit = MOCBANK_ACCOUNT_PATTERN.test(digits)

  const submit = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      onLinked(await linkMobileWallet({ accountNumber: digits }))
    } catch (linkError: unknown) {
      setError(describeWalletError(linkError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <View className="gap-3">
      <Text className="text-xs text-muted">
        Nhập số tài khoản Ví Mộc của bạn. Hệ thống tự tra tên chủ ví và đối
        chiếu với hồ sơ.
      </Text>
      <TextField
        label="Số tài khoản Ví Mộc"
        keyboardType="number-pad"
        placeholder="812345678901"
        value={accountNumber}
        onChangeText={setAccountNumber}
        error={numberError}
      />
      {error ? (
        <Text accessibilityRole="alert" className="text-xs text-danger">
          {error}
        </Text>
      ) : null}
      <Button
        disabled={!canSubmit}
        loading={busy}
        onPress={() => void submit()}
      >
        Liên kết ví
      </Button>
    </View>
  )
}

export function LandlordWalletCard(): React.ReactElement {
  const [wallet, setWallet] = useState<MobileWallet | null>(null)
  const [items, setItems] = useState<MobileWalletStatementItem[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [editing, setEditing] = useState(false)

  const load = useCallback(async (): Promise<void> => {
    setLoading(true)
    setFailed(false)
    try {
      const [nextWallet, statement] = await Promise.all([
        getMobileWallet(),
        getMobileWalletTransactions(),
      ])
      setWallet(nextWallet)
      setItems(statement.items)
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const handleLinked = (next: MobileWallet): void => {
    setWallet(next)
    setEditing(false)
    void load()
  }

  const linked = wallet?.status === 'linked'

  return (
    <Card className="mx-4 mt-4 gap-3">
      <Text className="font-display text-base font-bold text-fg">
        Ví nhận tiền
      </Text>
      {loading ? (
        <Text className="text-xs text-muted">Đang tải ví…</Text>
      ) : null}
      {failed ? (
        <View className="gap-2">
          <Text accessibilityRole="alert" className="text-xs text-danger">
            Không thể tải thông tin ví.
          </Text>
          <Button variant="secondary" onPress={() => void load()}>
            Thử lại
          </Button>
        </View>
      ) : null}

      {wallet && (!linked || editing) ? (
        <LinkForm onLinked={handleLinked} />
      ) : null}

      {wallet && linked && !editing ? (
        <View className="gap-3">
          <View className="rounded-xl bg-surface-muted p-3">
            <Text className="text-xs text-muted">
              Đã liên kết nhận tiền thuê
            </Text>
            <Text className="text-xs text-fg">
              {wallet.bank?.name} · {wallet.accountNumberMasked} ·{' '}
              {wallet.accountHolder}
            </Text>
          </View>
          <Button variant="secondary" onPress={() => setEditing(true)}>
            Đổi tài khoản
          </Button>
          {items.map(item => (
            <View
              key={`${item.refType}-${item.refId}`}
              className="flex-row items-center justify-between"
            >
              <View className="flex-shrink pr-2">
                <Text className="text-xs text-fg">{TYPE_LABEL[item.type]}</Text>
                <Text className="text-[10px] text-muted">
                  {item.description}
                </Text>
              </View>
              <Text
                className={
                  item.type === 'platform-fee'
                    ? 'text-xs font-bold text-danger'
                    : 'text-xs font-bold text-success'
                }
              >
                {item.type === 'platform-fee' ? '−' : '+'}
                {formatVnd(item.amount)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  )
}
