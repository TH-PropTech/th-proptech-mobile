import React, { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CostCalculatorSheet } from '@/features/living-cost/components/CostCalculatorSheet'
import {
  deleteLivingCostProfileMobile,
  getLivingCostProfilesMobile,
  type MobileLivingCostProfile,
} from '@/features/living-cost/api/living-cost-api'
import { useApp } from '@/hooks/use-app'
import { themeColors } from '@/shared/config/theme'

export function LivingCostScreen(): React.ReactElement {
  const { showToast } = useApp()
  const [calculatorVisible, setCalculatorVisible] = useState(false)
  const [profiles, setProfiles] = useState<MobileLivingCostProfile[]>([])
  const [loading, setLoading] = useState(true)

  const fetchProfiles = useCallback(async (): Promise<void> => {
    try {
      const result = await getLivingCostProfilesMobile()
      setProfiles(result.items)
    } catch (error: unknown) {
      showToast(
        error instanceof Error
          ? error.message
          : 'KhÃ´ng thá»ƒ táº£i há»“ sÆ¡ chi phÃ­',
        'error'
      )
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    void fetchProfiles()
  }, [fetchProfiles])

  const deleteProfile = async (profileId: string): Promise<void> => {
    try {
      await deleteLivingCostProfileMobile(profileId)
      setProfiles(current =>
        current.filter(profile => profile._id !== profileId)
      )
      showToast('ÄÃ£ xÃ³a há»“ sÆ¡ chi phÃ­', 'success')
    } catch (error: unknown) {
      showToast(
        error instanceof Error
          ? error.message
          : 'KhÃ´ng thá»ƒ xÃ³a há»“ sÆ¡ chi phÃ­',
        'error'
      )
    }
  }

  return (
    <View className="flex-1 bg-bg">
      <View className="border-b border-border bg-surface px-4 py-3.5">
        <Text className="text-base font-bold text-fg">Chi phí sinh hoạt</Text>
      </View>
      <View className="flex-1 p-5">
        <View className="items-center justify-center p-3">
          <View className="h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft">
            <Ionicons
              name="calculator-outline"
              size={28}
              color={themeColors.primary}
            />
          </View>
          <Text className="mt-4 text-center text-base font-bold text-fg">
            Kiểm tra tổng chi phí trước khi thuê
          </Text>
          <Text className="mt-2 text-center text-xs leading-5 text-muted">
            Tính tiền thuê, điện, nước, dịch vụ và so sánh với ngân sách hàng
            tháng của bạn.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setCalculatorVisible(true)}
            className="mt-5 flex-row items-center gap-2 rounded-xl bg-primary px-5 py-3 active:opacity-90"
          >
            <Ionicons name="calculator" size={18} color="white" />
            <Text className="text-xs font-bold text-white">
              Bắt đầu ước tính
            </Text>
          </Pressable>
        </View>
        <View className="mt-4">
          <Text className="mb-3 text-sm font-bold text-fg">
            Há»“ sÆ¡ Ä‘Ã£ lÆ°u
          </Text>
          {loading ? (
            <ActivityIndicator color={themeColors.primary} />
          ) : profiles.length === 0 ? (
            <Text className="text-xs text-muted">
              ChÆ°a cÃ³ há»“ sÆ¡ chi phÃ­.
            </Text>
          ) : (
            profiles.map(profile => (
              <View
                key={profile._id}
                className="mb-2 flex-row items-center justify-between rounded-xl border border-border bg-surface p-3"
              >
                <View>
                  <Text className="text-xs font-bold text-fg">
                    {profile.name}
                  </Text>
                  <Text className="mt-1 text-[11px] text-muted">
                    Æ¯á»›c tÃ­nh:{' '}
                    {new Intl.NumberFormat('vi-VN').format(
                      profile.totalEstimate.mid
                    )}{' '}
                    VND/thÃ¡ng
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="XÃ³a há»“ sÆ¡"
                  onPress={() => void deleteProfile(profile._id)}
                  className="h-8 w-8 items-center justify-center rounded-full bg-surface-muted"
                >
                  <Ionicons
                    name="trash-outline"
                    size={15}
                    color={themeColors.danger}
                  />
                </Pressable>
              </View>
            ))
          )}
        </View>
      </View>
      <CostCalculatorSheet
        visible={calculatorVisible}
        onClose={() => setCalculatorVisible(false)}
        onSaved={() => void fetchProfiles()}
      />
    </View>
  )
}
