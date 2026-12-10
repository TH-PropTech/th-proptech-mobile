import { Pressable, Text, View } from 'react-native'
import {
  hasGatewayChoice,
  isMomoMethodAvailable,
  momoLimitRange,
} from './gateway-choice'
import type { GatewayChoice } from './use-gateway-choice'

interface GatewayChooserProps {
  gateway: GatewayChoice
  /** Số tiền sắp thanh toán, để báo cách MoMo nào vượt hạn mức. */
  amount: number
  busy: boolean
}

const optionClass = (selected: boolean): string =>
  `rounded-xl border px-3 py-2 ${selected ? 'border-primary bg-primary-soft' : 'border-border bg-surface'}`

const labelClass = (selected: boolean): string =>
  `text-xs font-bold ${selected ? 'text-primary' : 'text-fg'}`

/** Bộ chọn cổng thanh toán, cách MoMo và cách ZaloPay; chỉ hiện khi backend bật cổng thật. */
function formatProviderLabel(label: string): string {
  return label
    .replace(/\(sandbox\)/gi, '(Thử nghiệm)')
    .replace(/provider\s+sandbox/gi, 'chế độ thử nghiệm')
}

export function GatewayChooser({
  gateway,
  amount,
  busy,
}: GatewayChooserProps): React.ReactElement | null {
  const limitNote = gateway.limitNoteFor(amount)
  return (
    <View className="gap-3">
      {gateway.error ? (
        <View className="gap-1">
          <Text className="text-xs text-danger">{gateway.error}</Text>
          <Pressable
            accessibilityLabel="Tải lại cổng thanh toán"
            onPress={gateway.retry}
          >
            <Text className="text-xs font-bold text-primary">Thử lại</Text>
          </Pressable>
        </View>
      ) : null}
      {hasGatewayChoice(gateway.providers) ? (
        <View
          accessibilityRole="radiogroup"
          className="flex-row flex-wrap gap-2"
        >
          {gateway.providers.map(option => {
            const selected = option.provider === gateway.provider
            const displayLabel = formatProviderLabel(option.label)
            return (
              <Pressable
                key={option.provider}
                accessibilityRole="radio"
                accessibilityState={{ selected, disabled: busy }}
                accessibilityLabel={displayLabel}
                disabled={busy}
                onPress={() => gateway.setProvider(option.provider)}
                className={optionClass(selected)}
              >
                <Text className={labelClass(selected)}>{displayLabel}</Text>
              </Pressable>
            )
          })}
        </View>
      ) : null}
      {gateway.momoMethods.length > 0 ? (
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Cách thanh toán MoMo"
          className="gap-2"
        >
          {gateway.momoMethods.map(option => {
            const selected = option.method === gateway.momoMethod
            const available = isMomoMethodAvailable(option, amount)
            return (
              <Pressable
                key={option.method}
                accessibilityRole="radio"
                accessibilityState={{ selected, disabled: busy || !available }}
                accessibilityLabel={option.label}
                disabled={busy || !available}
                onPress={() => gateway.setMomoMethod(option.method)}
                className={`${optionClass(selected)} ${available ? '' : 'opacity-50'}`}
              >
                <Text className={labelClass(selected)}>{option.label}</Text>
                <Text className="text-[10px] text-muted">
                  {available
                    ? `Hạn mức ${momoLimitRange(option)}`
                    : `Vượt hạn mức (${momoLimitRange(option)})`}
                </Text>
              </Pressable>
            )
          })}
        </View>
      ) : null}
      {gateway.zalopayMethods.length > 0 ? (
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Cách thanh toán ZaloPay"
          className="gap-2"
        >
          {gateway.zalopayMethods.map(option => {
            const selected = option.method === gateway.zalopayMethod
            return (
              <Pressable
                key={option.method}
                accessibilityRole="radio"
                accessibilityState={{ selected, disabled: busy }}
                accessibilityLabel={option.label}
                disabled={busy}
                onPress={() => gateway.setZalopayMethod(option.method)}
                className={optionClass(selected)}
              >
                <Text className={labelClass(selected)}>{option.label}</Text>
              </Pressable>
            )
          })}
        </View>
      ) : null}
      {limitNote ? (
        <Text className="text-xs text-warning">{limitNote}</Text>
      ) : null}
    </View>
  )
}
