import React from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { router, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { themeColors } from '@/shared/config/theme'
import { RentalApplicationsPanel } from '@/features/rental-application/components/RentalApplicationsPanel'
import { useRentalJourneys } from './use-rental-journeys'
import type { JourneyStepState, RentalJourneyView } from './rental-journey'

const STEP_ICON: Record<JourneyStepState, keyof typeof Ionicons.glyphMap> = {
  done: 'checkmark-circle',
  active: 'radio-button-on',
  upcoming: 'ellipse-outline',
  blocked: 'alert-circle',
}

const STEP_COLOR: Record<JourneyStepState, string> = {
  done: themeColors.success,
  active: themeColors.primary,
  upcoming: themeColors.muted,
  blocked: themeColors.danger,
}

export interface TabProgressProps {
  role: 'tenant' | 'landlord'
  isKycVerified: boolean
  cccdUploaded: boolean
  handleKycUpload: () => void
  handleVerifyKyc: () => void
}

function JourneyCard({
  journey,
}: {
  journey: RentalJourneyView
}): React.ReactElement {
  return (
    <View className="bg-white border border-border rounded-2xl p-4 gap-3">
      <View className="flex-row flex-wrap items-start justify-between gap-2">
        <Text className="min-w-0 flex-1 font-display text-xs font-bold text-fg">
          {journey.name}
        </Text>
        <Badge variant="primary">{journey.statusLabel}</Badge>
      </View>
      <View className="gap-1.5">
        <View className="flex-row justify-between">
          <Text className="text-[11px] font-bold uppercase text-muted">
            Tiến độ
          </Text>
          <Text className="text-[11px] font-bold text-primary">
            {journey.percent}%
          </Text>
        </View>
        <View className="h-2 w-full overflow-hidden rounded-full border border-border/20 bg-surface-muted">
          <View
            className="h-full rounded-full bg-primary"
            style={{ width: `${journey.percent}%` }}
          />
        </View>
      </View>
      <View className="gap-2.5">
        {journey.steps.map(step => (
          <View key={step.key} className="flex-row items-center gap-2">
            <Ionicons
              name={STEP_ICON[step.state]}
              size={18}
              color={STEP_COLOR[step.state]}
            />
            <Text className="flex-1 text-xs text-fg">{step.label}</Text>
          </View>
        ))}
      </View>
      {journey.contractId ? (
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            router.push(
              `/contracts/${encodeURIComponent(journey.contractId ?? '')}` as Href
            )
          }
          className="min-h-11 items-center justify-center rounded-xl border border-primary/30 bg-primary-soft"
        >
          <Text className="text-xs font-bold text-primary">Mở hợp đồng</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

function TenantJourneys(): React.ReactElement {
  const { journeys, loading, error, reload } = useRentalJourneys(true)
  if (loading) {
    return (
      <View accessibilityRole="progressbar" className="items-center py-6">
        <ActivityIndicator color={themeColors.primary} />
      </View>
    )
  }
  if (error) {
    return (
      <View
        accessibilityRole="alert"
        className="gap-3 rounded-2xl border border-danger/30 bg-white p-4"
      >
        <Text className="text-xs text-danger">{error}</Text>
        <Button variant="secondary" onPress={() => void reload()}>
          Thử lại
        </Button>
      </View>
    )
  }
  if (journeys.length === 0) {
    return (
      <View className="items-center gap-3 rounded-2xl border border-dashed border-border bg-white p-6">
        <Text className="text-center font-display text-sm font-bold text-fg">
          Bạn chưa có hồ sơ thuê
        </Text>
        <Text className="text-center text-xs leading-5 text-muted">
          Tìm một căn hộ phù hợp và gửi yêu cầu thuê. Hành trình từ duyệt đơn
          đến ký hợp đồng sẽ hiện ở đây.
        </Text>
        <Button onPress={() => router.push('/explore' as Href)}>
          Tìm căn hộ
        </Button>
      </View>
    )
  }
  return (
    <View className="gap-4">
      <Text className="font-display text-xs font-bold text-fg">
        Hành trình hợp đồng
      </Text>
      {journeys.map(journey => (
        <JourneyCard key={journey.id} journey={journey} />
      ))}
    </View>
  )
}

export function TabProgress({
  role,
  isKycVerified,
  cccdUploaded,
  handleKycUpload,
  handleVerifyKyc,
}: TabProgressProps): React.ReactElement {
  return (
    <View className="gap-4">
      {/* KYC Upload Action Box (Must complete KYC first) */}
      {!isKycVerified && (
        <View className="bg-white border border-border rounded-2xl p-4 gap-3 text-left">
          <View className="flex-row items-center gap-2 border-b border-border/50 pb-2">
            <Ionicons name="shield-checkmark" size={16} color="#C65A3A" />
            <Text className="font-display text-xs font-bold text-fg">
              Yêu cầu xác minh danh tính (KYC)
            </Text>
          </View>
          <Text className="text-[10px] text-muted leading-4">
            Bạn cần chụp ảnh hai mặt Căn cước công dân (CCCD) để kích hoạt chữ
            ký số và ký kết hợp đồng điện tử.
          </Text>
          <View className="flex-row gap-3">
            <Pressable
              onPress={handleKycUpload}
              className={`flex-1 border border-dashed rounded-xl p-3 items-center justify-center gap-1.5 ${
                cccdUploaded
                  ? 'bg-success-soft/20 border-success/30'
                  : 'bg-surface-muted/20 border-border'
              }`}
            >
              <Ionicons name="cloud-upload" size={18} color="#7A6A61" />
              <Text className="text-[9px] font-bold text-fg">
                {cccdUploaded ? 'Đã tải lên mặt trước' : 'Tải lên mặt trước'}
              </Text>
            </Pressable>
            <Pressable
              onPress={handleKycUpload}
              className={`flex-1 border border-dashed rounded-xl p-3 items-center justify-center gap-1.5 ${
                cccdUploaded
                  ? 'bg-success-soft/20 border-success/30'
                  : 'bg-surface-muted/20 border-border'
              }`}
            >
              <Ionicons name="cloud-upload" size={18} color="#7A6A61" />
              <Text className="text-[9px] font-bold text-fg">
                {cccdUploaded ? 'Đã tải lên mặt sau' : 'Tải lên mặt sau'}
              </Text>
            </Pressable>
          </View>
          <Pressable
            onPress={handleVerifyKyc}
            disabled={!cccdUploaded}
            className={`rounded-xl py-2 items-center active:opacity-90 mt-1 ${
              cccdUploaded
                ? 'bg-primary'
                : 'bg-surface-muted border border-border'
            }`}
          >
            <Text
              className={`font-bold text-xs ${cccdUploaded ? 'text-white' : 'text-muted'}`}
            >
              Gửi yêu cầu xác minh
            </Text>
          </Pressable>
        </View>
      )}

      {role === 'tenant' ? (
        <TenantJourneys />
      ) : (
        <RentalApplicationsPanel mode="landlord" />
      )}
    </View>
  )
}
