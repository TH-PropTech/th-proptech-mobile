import { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import {
  getMobilePaymentProviders,
  getMobilePayments,
  initMobileInvoice,
  initMobileRent,
  type MobilePayment,
  type MobilePaymentInit,
} from '../api/payments-api'
import { preferredGateway } from './gateway-choice'
import { usesRentEndpoint } from './late-penalty-state'
import { openGateway } from './open-gateway'
import { PaymentIntentCard } from './PaymentIntentCard'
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
      const provider = preferredGateway(await getMobilePaymentProviders())
      const choice = provider ? { provider } : {}
      const intent = usesRentEndpoint(payment)
        ? await initMobileRent(payment._id, choice)
        : await initMobileInvoice(payment._id, choice)
      setIntents(current => ({ ...current, [payment._id]: intent }))
      await openGateway(intent)
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Không thể tạo phiên thanh toán.'
      )
    } finally {
      setBusyId(null)
    }
  }

  if (payments.length === 0 && !error) return null

  return (
    <View className="gap-3">
      <Text className="text-sm font-bold text-fg">Thanh toán tiền thuê</Text>
      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
      {payments.map(payment => (
        <PaymentIntentCard
          key={payment._id}
          payment={payment}
          simulation={intents[payment._id]?.provider === 'mock-bank'}
          intent={intents[payment._id] ?? null}
          busy={busyId === payment._id}
          onPay={() => void pay(payment)}
        />
      ))}
    </View>
  )
}
