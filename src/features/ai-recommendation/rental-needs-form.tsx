import * as React from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router, type Href } from 'expo-router'
import { ChoiceChip } from '@/shared/ui/choice-chip'
import { TextField } from '@/shared/ui/text-field'
import { Button } from '@/shared/ui/button'
import { budgetError, useRentalNeeds } from './use-rental-needs'

const BUDGET_PRESETS = [3_000_000, 5_000_000, 8_000_000, 12_000_000, 20_000_000]
const BEDROOM_OPTIONS = [1, 2, 3, 4, 5]

/**
 * Màu công tắc theo kiểu của màn đăng ký. Phải đặt thumbColor: nếu không,
 * Android tô con chạy bằng màu nhấn mặc định (xanh ngọc) trên track cam.
 */
function switchColors(value: boolean): {
  trackColor: { false: string; true: string }
  thumbColor: string
  ios_backgroundColor: string
} {
  return {
    trackColor: { false: '#E3D8D0', true: '#F2B66D' },
    thumbColor: value ? '#C65A3A' : '#FFFDF9',
    ios_backgroundColor: '#E3D8D0',
  }
}

const formatVnd = (value: number): string =>
  new Intl.NumberFormat('vi-VN').format(value)

const formatSavedAt = (iso: string): string =>
  new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(iso))

function SectionLabel({ children }: { children: string }): React.ReactElement {
  return (
    <Text className="font-semibold text-xs uppercase tracking-wider text-fg">
      {children}
    </Text>
  )
}

/** Form nhu cầu thuê nhà trên một màn: lưu lần mới sẽ ghi đè bản cũ. */
export function RentalNeedsForm(): React.ReactElement {
  const {
    form,
    setField,
    locations,
    wards,
    savedAt,
    isLoading,
    isSaving,
    saveError,
    justSaved,
    canSave,
    save,
  } = useRentalNeeds()

  if (isLoading) {
    return (
      <View className="items-center justify-center py-16">
        <ActivityIndicator color="#C65A3A" />
      </View>
    )
  }

  const budgetMessage = budgetError(form.monthlyBudget)
  const cityNames = locations.map(l => l.city)
  if (form.city && !cityNames.includes(form.city)) cityNames.unshift(form.city)
  const wardNames = wards.map(w => w.name)
  if (form.ward && !wardNames.includes(form.ward)) wardNames.unshift(form.ward)

  return (
    <View className="gap-6">
      <View className="gap-2">
        <TextField
          label="Ngân sách thuê mỗi tháng (VND)"
          keyboardType="number-pad"
          value={form.monthlyBudget ? String(form.monthlyBudget) : ''}
          onChangeText={text => {
            const digits = text.replace(/\D/g, '')
            setField('monthlyBudget', digits ? Number(digits) : 0)
          }}
          error={budgetMessage ?? undefined}
          hint={
            budgetMessage
              ? undefined
              : `${formatVnd(form.monthlyBudget)} đ/tháng`
          }
        />
        <View className="flex-row flex-wrap gap-2">
          {BUDGET_PRESETS.map(value => (
            <ChoiceChip
              key={value}
              size="sm"
              label={`${value / 1_000_000} Tr`}
              selected={form.monthlyBudget === value}
              onPress={() => setField('monthlyBudget', value)}
            />
          ))}
        </View>
      </View>

      <View className="gap-2">
        <SectionLabel>Tỉnh/Thành phố</SectionLabel>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {cityNames.map(city => (
            <ChoiceChip
              key={city}
              size="sm"
              label={city}
              selected={form.city === city}
              onPress={() => setField('city', city)}
            />
          ))}
        </ScrollView>
      </View>

      <View className="gap-2">
        <SectionLabel>Phường/Xã</SectionLabel>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          <ChoiceChip
            size="sm"
            label="Bất kỳ phường nào"
            selected={form.ward === ''}
            onPress={() => setField('ward', '')}
          />
          {wardNames.map(ward => (
            <ChoiceChip
              key={ward}
              size="sm"
              label={ward}
              selected={form.ward === ward}
              onPress={() => setField('ward', ward)}
            />
          ))}
        </ScrollView>
      </View>

      <View className="gap-2">
        <SectionLabel>Số phòng ngủ</SectionLabel>
        <View className="flex-row flex-wrap gap-2">
          {BEDROOM_OPTIONS.map(value => (
            <ChoiceChip
              key={value}
              label={value === 5 ? '5+' : String(value)}
              selected={form.bedrooms === value}
              onPress={() => setField('bedrooms', value)}
            />
          ))}
        </View>
      </View>

      <View className="gap-3">
        <View className="flex-row items-center justify-between rounded-2xl border border-border bg-surface px-4 py-3">
          <Text className="font-body text-sm text-fg">Cần chỗ đỗ xe</Text>
          <Switch
            accessibilityLabel="Cần chỗ đỗ xe"
            value={form.needsParking}
            onValueChange={value => setField('needsParking', value)}
            {...switchColors(form.needsParking)}
          />
        </View>
        <View className="flex-row items-center justify-between rounded-2xl border border-border bg-surface px-4 py-3">
          <Text className="font-body text-sm text-fg">Cần phòng gym</Text>
          <Switch
            accessibilityLabel="Cần phòng gym"
            value={form.needsGym}
            onValueChange={value => setField('needsGym', value)}
            {...switchColors(form.needsGym)}
          />
        </View>
      </View>

      {saveError ? (
        <Text
          accessibilityRole="alert"
          className="font-body text-sm text-danger"
        >
          {saveError}
        </Text>
      ) : null}

      {justSaved ? (
        <View className="flex-row items-center gap-1.5">
          <Ionicons name="checkmark-circle" size={16} color="#6B8E4E" />
          <Text className="font-body text-sm text-[#6B8E4E]">
            Đã lưu nhu cầu thuê nhà.
          </Text>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.navigate('/(tabs)' as Href)}
          >
            <Text className="font-bold text-sm text-[#9F3F2A] underline">
              Xem gợi ý
            </Text>
          </Pressable>
        </View>
      ) : null}

      <View className="gap-2">
        <Button
          onPress={() => {
            void save()
          }}
          disabled={!canSave}
          loading={isSaving}
          accessibilityLabel="Lưu nhu cầu"
        >
          Lưu nhu cầu
        </Button>
        <Text className="text-center font-body text-xs text-muted">
          {savedAt
            ? `Cập nhật lần cuối: ${formatSavedAt(savedAt)}`
            : 'Lưu nhu cầu để nhận gợi ý căn hộ phù hợp trên trang chủ.'}
        </Text>
      </View>
    </View>
  )
}
