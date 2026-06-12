import { Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import type { JourneyStep } from '@/domain/types'
import { shortenHash } from '@/shared/lib/format'

interface JourneyRailProps {
  steps: JourneyStep[]
}

export function JourneyRail({ steps }: JourneyRailProps): React.ReactElement {
  return (
    <View>
      {steps.map((step, index) => {
        const completed = step.status === 'completed'
        const current = step.status === 'current'
        const last = index === steps.length - 1

        return (
          <View key={step.id} className="flex-row gap-4">
            <View className="items-center">
              <View
                className={
                  completed
                    ? 'h-9 w-9 items-center justify-center rounded-full bg-success'
                    : current
                      ? 'h-9 w-9 items-center justify-center rounded-full bg-primary'
                      : 'h-9 w-9 items-center justify-center rounded-full border border-border bg-surface-muted'
                }
              >
                {completed ? (
                  <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                ) : (
                  <Text
                    className={
                      current
                        ? 'font-bold text-xs text-white'
                        : 'font-bold text-xs text-muted'
                    }
                  >
                    {index + 1}
                  </Text>
                )}
              </View>
              {!last ? (
                <View
                  className={
                    completed
                      ? 'min-h-16 w-0.5 flex-1 bg-success/40'
                      : 'min-h-16 w-0.5 flex-1 bg-border'
                  }
                />
              ) : null}
            </View>
            <View className="flex-1 pb-7 pt-1">
              <View className="flex-row items-center justify-between gap-3">
                <Text className="font-semibold text-sm text-fg">
                  {step.label}
                </Text>
                <Text
                  className={
                    completed
                      ? 'font-bold text-[10px] uppercase text-success'
                      : current
                        ? 'font-bold text-[10px] uppercase text-primary'
                        : 'font-bold text-[10px] uppercase text-subtle'
                  }
                >
                  {completed ? 'Hoàn tất' : current ? 'Đang xử lý' : 'Sắp tới'}
                </Text>
              </View>
              {step.description ? (
                <Text className="mt-1 font-body text-xs leading-5 text-muted">
                  {step.description}
                </Text>
              ) : null}
              {step.proofHash ? (
                <View className="mt-2 self-start rounded-lg bg-surface-muted px-2.5 py-1.5">
                  <Text className="font-medium text-[10px] text-muted">
                    Proof: {shortenHash(step.proofHash)}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        )
      })}
    </View>
  )
}
