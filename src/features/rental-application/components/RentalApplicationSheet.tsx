import { Ionicons } from '@expo/vector-icons'
import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native'
import { themeColors } from '@/shared/config/theme'
import { createRentalApplicationMobile } from '../api/rental-application-api'
import type { RentalPackage } from '@/domain/types'

interface RentalApplicationSheetProps {
  visible: boolean
  apartmentId: string
  packages?: RentalPackage[] | undefined
  onClose: () => void
}

export function RentalApplicationSheet({
  visible,
  apartmentId,
  packages = [],
  onClose,
}: RentalApplicationSheetProps): React.ReactElement {
  const [occupants, setOccupants] = useState(1)
  const [moveInDate, setMoveInDate] = useState('')
  const [leaseDurationMonths, setLeaseDurationMonths] = useState(12)
  const [selectedPackageId, setSelectedPackageId] = useState('')
  const [occupation, setOccupation] = useState('')
  const [hasPets, setHasPets] = useState(false)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const activePackages = packages.filter(item => item.status === 'active')
  const selectedPackage = activePackages.find(
    item => item.packageId === selectedPackageId
  )
  const canSubmit =
    occupation.trim().length > 0 &&
    /^\d{4}-\d{2}-\d{2}$/.test(moveInDate) &&
    occupants >= 1 &&
    leaseDurationMonths >= 1 &&
    (activePackages.length === 0 || selectedPackage !== undefined)

  useEffect(() => {
    if (!visible) {
      setSubmitted(false)
      setError(null)
    }
  }, [visible])

  const submit = async (): Promise<void> => {
    if (!canSubmit) return
    setSaving(true)
    setError(null)
    try {
      await createRentalApplicationMobile({
        apartmentId,
        ...(selectedPackage
          ? {
              packageId: selectedPackage.packageId,
              packageVersion: selectedPackage.version,
            }
          : {}),
        occupants,
        moveInDate,
        leaseDurationMonths:
          selectedPackage?.durationMonths ?? leaseDurationMonths,
        occupation: occupation.trim(),
        hasPets,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      })
      setSubmitted(true)
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Không thể gửi đơn thuê'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/50">
        <View className="max-h-[90%] rounded-t-3xl bg-surface p-5">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="font-display text-lg font-bold text-fg">
              Đăng ký thuê căn hộ
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng đơn đăng ký thuê"
              onPress={onClose}
              className="h-11 w-11 items-center justify-center rounded-full bg-surface-muted"
            >
              <Ionicons name="close" size={22} color={themeColors.fg} />
            </Pressable>
          </View>
          {submitted ? (
            <View className="items-center gap-3 py-8">
              <Ionicons
                name="checkmark-circle-outline"
                size={42}
                color={themeColors.success}
              />
              <Text className="text-center text-base font-bold text-fg">
                Đã gửi đơn cho chủ nhà
              </Text>
              <Text className="text-center text-sm text-muted">
                Trạng thái ban đầu là đang chờ xử lý.
              </Text>
            </View>
          ) : (
            <ScrollView contentContainerClassName="gap-4">
              <NumberField
                label="Số người ở"
                value={occupants}
                min={1}
                max={20}
                onChange={setOccupants}
              />
              <TextField
                label="Ngày dự kiến chuyển vào"
                value={moveInDate}
                placeholder="YYYY-MM-DD"
                onChange={setMoveInDate}
              />
              <NumberField
                label="Thời hạn thuê (tháng)"
                value={leaseDurationMonths}
                min={1}
                max={60}
                onChange={setLeaseDurationMonths}
                hidden={activePackages.length > 0}
              />
              {activePackages.length > 0 ? (
                <RentalPackageSelector
                  packages={activePackages}
                  selectedPackageId={selectedPackageId}
                  onSelect={setSelectedPackageId}
                />
              ) : null}
              <TextField
                label="Nghề nghiệp"
                value={occupation}
                placeholder="Nhập nghề nghiệp"
                onChange={setOccupation}
              />
              <View className="flex-row items-center justify-between rounded-xl border border-border p-3">
                <Text className="text-sm text-fg">Có vật nuôi</Text>
                <Switch
                  value={hasPets}
                  onValueChange={setHasPets}
                  trackColor={{ true: themeColors.primary }}
                />
              </View>
              <TextField
                label="Ghi chú (không bắt buộc)"
                value={notes}
                placeholder="Thông tin cần trao đổi thêm"
                multiline
                onChange={setNotes}
              />
              {error ? (
                <Text className="text-sm text-danger">{error}</Text>
              ) : null}
              <Pressable
                accessibilityRole="button"
                disabled={!canSubmit || saving}
                onPress={() => void submit()}
                className="min-h-12 items-center justify-center rounded-xl bg-primary px-4 disabled:opacity-50"
              >
                {saving ? (
                  <ActivityIndicator color={themeColors.onPrimary} />
                ) : (
                  <Text className="font-bold text-on-primary">
                    Gửi đơn đăng ký
                  </Text>
                )}
              </Pressable>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  )
}

function TextField({
  label,
  value,
  placeholder,
  multiline = false,
  onChange,
}: {
  label: string
  value: string
  placeholder: string
  multiline?: boolean
  onChange: (value: string) => void
}): React.ReactElement {
  return (
    <View className="gap-1.5">
      <Text className="text-xs font-semibold text-muted">{label}</Text>
      <TextInput
        value={value}
        placeholder={placeholder}
        placeholderTextColor={themeColors.muted}
        multiline={multiline}
        onChangeText={onChange}
        className="min-h-12 rounded-xl border border-border bg-surface-muted px-3 text-sm text-fg"
      />
    </View>
  )
}

function NumberField({
  label,
  value,
  min,
  max,
  onChange,
  hidden = false,
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
  hidden?: boolean
}): React.ReactElement {
  if (hidden) return <View className="hidden" />
  return (
    <View className="gap-1.5">
      <Text className="text-xs font-semibold text-muted">{label}</Text>
      <View className="flex-row items-center justify-between rounded-xl border border-border p-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Giảm ${label}`}
          disabled={value <= min}
          onPress={() => onChange(value - 1)}
          className="h-11 w-11 items-center justify-center rounded-lg bg-surface-muted disabled:opacity-40"
        >
          <Ionicons name="remove" size={20} color={themeColors.fg} />
        </Pressable>
        <Text className="text-base font-bold text-fg">{value}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Tăng ${label}`}
          disabled={value >= max}
          onPress={() => onChange(value + 1)}
          className="h-11 w-11 items-center justify-center rounded-lg bg-surface-muted disabled:opacity-40"
        >
          <Ionicons name="add" size={20} color={themeColors.fg} />
        </Pressable>
      </View>
    </View>
  )
}

function RentalPackageSelector({
  packages,
  selectedPackageId,
  onSelect,
}: {
  packages: RentalPackage[]
  selectedPackageId: string
  onSelect: (packageId: string) => void
}): React.ReactElement {
  return (
    <View className="gap-2">
      <Text className="text-xs font-semibold text-muted">
        Gói thuê đã duyệt
      </Text>
      {packages.map(item => {
        const selected = item.packageId === selectedPackageId
        return (
          <Pressable
            key={`${item.packageId}-${item.version}`}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onSelect(item.packageId)}
            className={`rounded-xl border p-3 ${
              selected
                ? 'border-primary bg-primary-soft'
                : 'border-border bg-surface-muted'
            }`}
          >
            <Text className="text-sm font-bold text-fg">
              {item.durationMonths} tháng · {formatMoney(item.monthlyRent)}{' '}
              đ/tháng
            </Text>
            <Text className="mt-1 text-xs text-muted">
              Tiền cọc dự kiến {formatMoney(item.resolvedDepositAmount)} đ ·
              phiên bản {item.version}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

function formatMoney(value: number): string {
  return new Intl.NumberFormat('vi-VN').format(value)
}
