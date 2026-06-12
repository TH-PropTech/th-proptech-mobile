import React from 'react'
import { Text, View, Pressable, ScrollView, Modal } from 'react-native'
import type { PropertyDetail } from '@/domain/types'
import type { ExplainData } from './analytics/types'
import { PriceTrendChart } from './analytics/price-trend-chart'
import { BlockchainTrust } from './analytics/blockchain-trust'
import { LivingRadar } from './analytics/living-radar'
import { EnergyRating } from './analytics/energy-rating'
import { CostAllocation } from './analytics/cost-allocation'
import { RentCalculator } from './analytics/rent-calculator'
import { CommuteEstimator } from './analytics/commute-estimator'
import { ComparisonMatrix } from './analytics/comparison-matrix'

interface PropertyAnalyticsProps {
  property: PropertyDetail
}

export function PropertyAnalytics({
  property,
}: PropertyAnalyticsProps): React.ReactElement {
  const [explainModal, setExplainModal] = React.useState<ExplainData | null>(
    null
  )

  const handleExplain = (data: ExplainData): void => {
    setExplainModal(data)
  }

  return (
    <View className="gap-6 mt-4 pb-10">
      <PriceTrendChart property={property} onExplain={handleExplain} />
      <BlockchainTrust property={property} onExplain={handleExplain} />
      <LivingRadar property={property} onExplain={handleExplain} />
      <EnergyRating property={property} onExplain={handleExplain} />
      <CostAllocation property={property} onExplain={handleExplain} />
      <RentCalculator property={property} onExplain={handleExplain} />
      <CommuteEstimator property={property} onExplain={handleExplain} />
      <ComparisonMatrix property={property} onExplain={handleExplain} />

      {/* Logic Explanation Modal */}
      {explainModal !== null && (
        <Modal
          visible={explainModal !== null}
          transparent={true}
          statusBarTranslucent={true}
          animationType="fade"
          onRequestClose={() => setExplainModal(null)}
        >
          <Pressable
            className="absolute inset-0 flex-1 justify-center items-center bg-black/75 p-4"
            onPress={() => setExplainModal(null)}
          >
            <Pressable
              className="bg-white border border-border rounded-3xl w-full max-w-[90%] p-5 shadow-2xl gap-4 max-h-[85%]"
              onPress={e => e.stopPropagation()}
            >
              <Text className="font-display font-extrabold text-base text-fg border-b border-border pb-3">
                {explainModal.title}
              </Text>

              <ScrollView
                showsVerticalScrollIndicator={false}
                className="max-h-[380px] pr-1"
                contentContainerStyle={{ gap: 14 }}
              >
                <View className="gap-1">
                  <Text className="text-[9px] font-extrabold text-muted-foreground uppercase tracking-wider">
                    Nguyên lý hoạt động:
                  </Text>
                  <Text className="font-body text-xs text-fg-muted leading-5 font-semibold">
                    {explainModal.description}
                  </Text>
                </View>

                {explainModal.formula && (
                  <View className="bg-surface-muted border border-border/80 rounded-xl p-3.5 gap-1 shadow-inner">
                    <Text className="text-[9px] font-extrabold text-primary uppercase tracking-wider">
                      Công thức tính toán:
                    </Text>
                    <Text className="font-mono text-xs text-primary font-bold">
                      {explainModal.formula}
                    </Text>
                  </View>
                )}

                {explainModal.visualExample && (
                  <View className="bg-success-soft border border-success/20 rounded-xl p-3.5 gap-1">
                    <Text className="text-[9px] font-extrabold text-success uppercase tracking-wider">
                      Ví dụ trực quan:
                    </Text>
                    <Text className="font-body text-xs text-success font-semibold leading-5">
                      {explainModal.visualExample}
                    </Text>
                  </View>
                )}

                {explainModal.steps && (
                  <View className="gap-2 pt-1">
                    <Text className="text-[9px] font-extrabold text-muted-foreground uppercase tracking-wider">
                      Các bước xử lý:
                    </Text>
                    <View className="gap-1.5 pl-1">
                      {explainModal.steps.map((step, idx) => (
                        <Text
                          key={idx}
                          className="font-body text-xs text-fg-muted font-bold leading-5"
                        >
                          {idx + 1}. {step}
                        </Text>
                      ))}
                    </View>
                  </View>
                )}
              </ScrollView>

              <Pressable
                onPress={() => setExplainModal(null)}
                className="bg-primary py-3.5 rounded-xl items-center active:opacity-90 w-full mt-1 shadow-md shadow-primary/10"
              >
                <Text className="font-display font-bold text-xs text-white">
                  Đóng giải thích
                </Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </View>
  )
}
