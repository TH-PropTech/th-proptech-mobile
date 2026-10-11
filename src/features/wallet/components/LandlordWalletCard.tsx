import React, { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { ChoiceChip } from '@/shared/ui/choice-chip'
import { TextField } from '@/shared/ui/text-field'
import {
  getMobileWallet,
  getMobileWalletBanks,
  getMobileWalletTransactions,
  linkMobileWallet,
  type MobileWallet,
  type MobileWalletBank,
  type MobileWalletTransaction,
} from '../api/wallet-api'
import { describeWalletError, formatVnd } from '../wallet-errors'

const ACCOUNT_NUMBER_PATTERN = /^\d{6,19}$/

const TYPE_LABEL: Record<MobileWalletTransaction['type'], string> = {
  'payout-credit': 'Nhận tiền thuê',
  'platform-fee-debit': 'Trả phí sàn',
  'platform-fee-refund': 'Hoàn tiền',
}

function LinkForm({
  banks,
  onLinked,
}: {
  banks: MobileWalletBank[]
  onLinked: (wallet: MobileWallet) => void
}): React.ReactElement {
  const [bankCode, setBankCode] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [accountHolder, setAccountHolder] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const digits = accountNumber.replace(/\s+/g, '')
  const numberError =
    digits.length > 0 && !ACCOUNT_NUMBER_PATTERN.test(digits)
      ? 'Số tài khoản gồm 6–19 chữ số.'
      : undefined
  const canSubmit =
    bankCode !== '' &&
    ACCOUNT_NUMBER_PATTERN.test(digits) &&
    accountHolder.trim().length >= 2

  const submit = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      onLinked(
        await linkMobileWallet({
          bankCode,
          accountNumber: digits,
          accountHolder: accountHolder.trim(),
        })
      )
    } catch (linkError: unknown) {
      setError(describeWalletError(linkError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <View className="gap-3">
      <Text className="font-semibold text-xs uppercase tracking-wider text-fg">
        Ngân hàng
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {banks.map(bank => (
          <ChoiceChip
            key={bank.code}
            label={bank.name}
            selected={bankCode === bank.code}
            onPress={() => setBankCode(bank.code)}
          />
        ))}
      </View>
      <TextField
        label="Số tài khoản"
        keyboardType="number-pad"
        value={accountNumber}
        onChangeText={setAccountNumber}
        error={numberError}
      />
      <TextField
        label="Tên chủ tài khoản"
        hint="Trùng với họ tên trên hồ sơ"
        autoCapitalize="characters"
        value={accountHolder}
        onChangeText={setAccountHolder}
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
        Liên kết ngân hàng
      </Button>
    </View>
  )
}

export function LandlordWalletCard(): React.ReactElement {
  const [wallet, setWallet] = useState<MobileWallet | null>(null)
  const [banks, setBanks] = useState<MobileWalletBank[]>([])
  const [items, setItems] = useState<MobileWalletTransaction[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [editing, setEditing] = useState(false)

  const load = useCallback(async (): Promise<void> => {
    setLoading(true)
    setFailed(false)
    try {
      const [nextWallet, nextBanks, statement] = await Promise.all([
        getMobileWallet(),
        getMobileWalletBanks(),
        getMobileWalletTransactions(),
      ])
      setWallet(nextWallet)
      setBanks(nextBanks)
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
        <LinkForm banks={banks} onLinked={handleLinked} />
      ) : null}

      {wallet && linked && !editing ? (
        <View className="gap-3">
          <View className="rounded-xl bg-surface-muted p-3">
            <Text className="text-xs text-muted">Số dư khả dụng</Text>
            <Text className="font-display text-lg font-bold text-fg">
              {formatVnd(wallet.balance)}
            </Text>
            <Text className="mt-1 text-[10px] text-muted">
              Đã nhận {formatVnd(wallet.totalReceived)} · Phí sàn đã trả{' '}
              {formatVnd(wallet.totalFeesPaid)}
            </Text>
          </View>
          <Text className="text-xs text-fg">
            {wallet.bank?.name} · {wallet.accountNumberMasked} ·{' '}
            {wallet.accountHolder}
          </Text>
          <Button variant="secondary" onPress={() => setEditing(true)}>
            Đổi tài khoản
          </Button>
          {items.map(item => (
            <View
              key={item._id}
              className="flex-row items-center justify-between"
            >
              <Text className="text-xs text-fg">{TYPE_LABEL[item.type]}</Text>
              <Text
                className={
                  item.type === 'platform-fee-debit'
                    ? 'text-xs font-bold text-danger'
                    : 'text-xs font-bold text-success'
                }
              >
                {item.type === 'platform-fee-debit' ? '−' : '+'}
                {formatVnd(item.amount)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  )
}
