import { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import {
  getMobilePayments,
  initMobileInvoice,
  initMobileRent,
  type MobilePayment,
  type MobilePaymentInit,
} from '../api/payments-api'
import { GatewayChooser } from './GatewayChooser'
import { canPayPayment, usesRentEndpoint } from './late-penalty-state'
import { openGateway } from './open-gateway'
import { PaymentIntentCard } from './PaymentIntentCard'
import { useGatewayChoice } from './use-gateway-choice'
import { usePaymentReturn } from './use-payment-return'

export interface RentPaymentsCardProps {
  contractId: string
}

/** Tenant's monthly rent and invoices; pays through Ví Mộc and reloads on return. */
export function RentPaymentsCard({
  contractId,
}: RentPaymentsCardProps): React.ReactElement | null {
  const [payments, setPayments] = useState<MobilePayment[]>([])
  const [intents, setIntents] = useState<Record<string, MobilePaymentInit>>({})
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const gateway = useGatewayChoice()

  const load = useCallback(async (): Promise<void> => {
    try {
      setPayments(await getMobilePayments(contractId))
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Không tải được khoản thanh toán.'
      )
    }
  }, [contractId])

  useEffect(() => {
    void load()
  }, [load])

  usePaymentReturn(() => {
    void load()
  })

  const pay = async (payment: MobilePayment): Promise<void> => {
    setBusyId(payment._id)
    setError(null)
    try {
      const intent = usesRentEndpoint(payment)
        ? await initMobileRent(payment._id, gateway.choice)
        : await initMobileInvoice(payment._id, gateway.choice)
      setIntents(current => ({ ...current, [payment._id]: intent }))
      await openGateway(intent)
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Chưa thể bắt đầu thanh toán. Vui lòng thử lại.'
      )
    } finally {
      setBusyId(null)
    }
  }

  if (payments.length === 0 && !error) return null

  const payable = payments.filter(payment => canPayPayment(payment))
  const hasPayable = payable.length > 0
  // Hạn mức MoMo kiểm theo từng khoản; bộ chọn dùng khoản đầu tiên làm mốc hiển thị.
  const chooserAmount = payable[0]?.amount ?? 0

  return (
    <View className="gap-3">
      <Text className="text-sm font-bold text-fg">Thanh toán tiền thuê</Text>
      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
      {hasPayable ? (
        <GatewayChooser
          gateway={gateway}
          amount={chooserAmount}
          busy={busyId !== null}
        />
      ) : null}
      {payments.map(payment => (
        <PaymentIntentCard
          key={payment._id}
          payment={payment}
          simulation={intents[payment._id]?.provider === 'mock-bank'}
          intent={intents[payment._id] ?? null}
          busy={busyId === payment._id}
          blockedReason={gateway.limitNoteFor(payment.amount)}
          onPay={() => void pay(payment)}
        />
      ))}
    </View>
  )
}
