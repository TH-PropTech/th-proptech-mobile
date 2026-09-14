import { Ionicons } from '@expo/vector-icons'
import { useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native'
import { themeColors } from '@/shared/config/theme'
import {
  createRentalApplicationMobile,
  getRentalApplicationContextMobile,
  isRentalTermsStaleError,
  type MobileRentalApplicationContext,
} from '../api/rental-application-api'

interface RentalApplicationSheetProps {
  visible: boolean
  apartmentId: string
  onClose: () => void
}

type Step = 1 | 2 | 3

export function RentalApplicationSheet({
  visible,
  apartmentId,
  onClose,
}: RentalApplicationSheetProps): React.ReactElement {
  const [context, setContext] = useState<MobileRentalApplicationContext | null>(
    null
  )
  const [step, setStep] = useState<Step>(1)
  const [occupants, setOccupants] = useState(1)
  const [moveInDate, setMoveInDate] = useState('')
  const [occupation, setOccupation] = useState('')
  const [hasPets, setHasPets] = useState(false)
  const [notes, setNotes] = useState('')
  const [selectedPackageId, setSelectedPackageId] = useState('')
  const [acknowledged, setAcknowledged] = useState<string[]>([])
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    if (!visible) {
      setSubmitted(false)
      setError(null)
      setTermsAccepted(false)
      return
    }
    setLoading(true)
    setStep(1)
    setTermsAccepted(false)
    void getRentalApplicationContextMobile(apartmentId)
      .then(result => {
        setContext(result)
        const first = result.packages.find(item => item.status === 'active')
        setSelectedPackageId(first?.packageId ?? '')
      })
      .catch(loadError =>
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'Không thể tải điều kiện thuê'
        )
      )
      .finally(() => setLoading(false))
  }, [apartmentId, visible])

  const activePackages = useMemo(
    () => context?.packages.filter(item => item.status === 'active') ?? [],
    [context]
  )
  const selectedPackage = activePackages.find(
    item => item.packageId === selectedPackageId
  )
  const requiredIds =
    context?.disclosure.items
      .filter(item => item.required)
      .map(item => item.id) ?? []
  const allAcknowledged = requiredIds.every(id => acknowledged.includes(id))
  const isTermsSatisfied = !context?.terms || termsAccepted
  const canContinue = Boolean(
    context?.eligible &&
    selectedPackage &&
    occupation.trim() &&
    /^\d{4}-\d{2}-\d{2}$/.test(moveInDate)
  )

  const submit = async (): Promise<void> => {
    if (
      !context ||
      !selectedPackage ||
      !canContinue ||
      !allAcknowledged ||
      !isTermsSatisfied
    )
      return
    setSaving(true)
    setError(null)
    try {
      await createRentalApplicationMobile({
        apartmentId,
        packageId: selectedPackage.packageId,
        packageVersion: selectedPackage.version,
        occupants,
        moveInDate,
        occupation: occupation.trim(),
        hasPets,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        disclosureVersion: context.disclosure.version,
        acknowledgedDisclosureIds: acknowledged,
        ...(context.terms
          ? {
              acceptedTermsVersion: context.terms.version,
              acceptedTermsHash: context.terms.hash,
            }
          : {}),
      })
      setSubmitted(true)
    } catch (submitError) {
      if (isRentalTermsStaleError(submitError)) {
        setError(
          'Điều khoản dịch vụ vừa được cập nhật phiên bản mới. Vui lòng xem lại và xác nhận để tiếp tục.'
        )
        setTermsAccepted(false)
        void getRentalApplicationContextMobile(apartmentId).then(refreshed => {
          setContext(refreshed)
        })
      } else {
        setError(
          submitError instanceof Error
            ? submitError.message
            : 'Không thể gửi yêu cầu thuê'
        )
      }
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
              Đặt thuê căn hộ
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng đặt thuê"
              onPress={onClose}
              className="h-11 w-11 items-center justify-center rounded-full bg-surface-muted"
            >
              <Ionicons name="close" size={22} color={themeColors.fg} />
            </Pressable>
          </View>
          {loading ? <ActivityIndicator color={themeColors.primary} /> : null}
          {error && !context ? (
            <Text className="text-sm text-danger">{error}</Text>
          ) : null}
          {!loading &&
          context &&
          (!context.enabled ||
            !context.eligible ||
            activePackages.length === 0) ? (
            <Text className="text-sm text-muted">
              {!context.enabled
                ? 'Luồng đặt thuê đang tạm bảo trì.'
                : 'Căn hộ chưa đủ điều kiện nhận yêu cầu thuê.'}
            </Text>
          ) : null}
          {submitted ? (
            <View className="items-center gap-3 py-8">
              <Ionicons
                name="checkmark-circle-outline"
                size={42}
                color={themeColors.success}
              />
              <Text className="text-center text-base font-bold text-fg">
                Đã gửi yêu cầu thuê
              </Text>
              <Text className="text-center text-sm text-muted">
                Chủ nhà sẽ xem xét trước khi tạo bản nháp hợp đồng.
              </Text>
              <Text className="text-center text-xs text-muted max-w-xs mt-1">
                Cam kết điều khoản và chữ ký số được lưu giữ toàn vẹn và sẽ được
                đồng bộ lên mạng lưới Hyperledger Fabric khi hợp đồng thuê chính
                thức có hiệu lực.
              </Text>
            </View>
          ) : null}
          {!loading &&
          context?.eligible &&
          activePackages.length > 0 &&
          !submitted ? (
            <ScrollView contentContainerClassName="gap-4">
              <Text className="text-xs font-semibold text-muted">
                Bước {step}/3
              </Text>
              {step === 1 ? (
                <>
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
                  <Pressable
                    accessibilityRole="button"
                    disabled={!canContinue}
                    onPress={() => setStep(2)}
                    className="min-h-12 items-center justify-center rounded-xl bg-primary px-4 disabled:opacity-50"
                  >
                    <Text className="font-bold text-on-primary">
                      Tiếp tục chọn gói
                    </Text>
                  </Pressable>
                </>
              ) : null}
              {step === 2 ? (
                <>
                  <RentalPackageSelector
                    packages={activePackages}
                    selectedPackageId={selectedPackageId}
                    onSelect={setSelectedPackageId}
                  />
                  <View className="flex-row gap-2">
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setStep(1)}
                      className="min-h-12 flex-1 items-center justify-center rounded-xl border border-border"
                    >
                      <Text className="font-bold text-fg">Quay lại</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      disabled={!selectedPackage}
                      onPress={() => setStep(3)}
                      className="min-h-12 flex-1 items-center justify-center rounded-xl bg-primary disabled:opacity-50"
                    >
                      <Text className="font-bold text-on-primary">
                        Xem điều khoản
                      </Text>
                    </Pressable>
                  </View>
                </>
              ) : null}
              {step === 3 ? (
                <>
                  <View className="rounded-xl border border-border bg-surface-muted p-3">
                    <Text className="text-sm font-bold text-fg">
                      {selectedPackage?.durationMonths} tháng ·{' '}
                      {formatMoney(selectedPackage?.monthlyRent ?? 0)} đ/tháng
                    </Text>
                    <Text className="mt-1 text-xs text-muted">
                      Cọc dự kiến{' '}
                      {formatMoney(selectedPackage?.resolvedDepositAmount ?? 0)}{' '}
                      đ
                    </Text>
                  </View>
                  {context.disclosure.items.map(item => (
                    <Pressable
                      key={item.id}
                      accessibilityRole="checkbox"
                      accessibilityState={{
                        checked: acknowledged.includes(item.id),
                      }}
                      onPress={() =>
                        setAcknowledged(current =>
                          current.includes(item.id)
                            ? current.filter(id => id !== item.id)
                            : [...current, item.id]
                        )
                      }
                      className="flex-row gap-2"
                    >
                      <Ionicons
                        name={
                          acknowledged.includes(item.id)
                            ? 'checkbox'
                            : 'square-outline'
                        }
                        size={22}
                        color={themeColors.primary}
                      />
                      <Text className="flex-1 text-sm text-fg">
                        {item.title}: {item.body}
                      </Text>
                    </Pressable>
                  ))}
                  {context.terms ? (
                    <View className="rounded-xl border border-border bg-surface-muted p-3.5 gap-2.5">
                      <Pressable
                        accessibilityRole="checkbox"
                        accessibilityLabel="Xác nhận đồng ý điều khoản dịch vụ"
                        accessibilityState={{ checked: termsAccepted }}
                        onPress={() => setTermsAccepted(prev => !prev)}
                        className="flex-row items-start gap-2.5"
                      >
                        <Ionicons
                          name={termsAccepted ? 'checkbox' : 'square-outline'}
                          size={22}
                          color={themeColors.primary}
                        />
                        <View className="flex-1 gap-1">
                          <Text className="text-xs text-fg leading-relaxed">
                            Tôi đã đọc, hiểu rõ và đồng ý tuân thủ{' '}
                            <Text className="font-bold text-primary">
                              Quy định dịch vụ công và Điều khoản thuê căn hộ
                              (phiên bản v{context.terms.version})
                            </Text>{' '}
                            được công bố theo Luật Nhà ở 2023, Luật Kinh doanh
                            BĐS 2023.
                          </Text>
                          <Pressable
                            accessibilityRole="link"
                            accessibilityLabel="Mở liên kết xem điều khoản"
                            onPress={() => {
                              const targetUrl =
                                context.terms?.url &&
                                context.terms.url.startsWith('http')
                                  ? context.terms.url
                                  : 'https://th-proptech.vn/terms'
                              void Linking.openURL(targetUrl)
                            }}
                            className="flex-row items-center gap-1 mt-0.5"
                          >
                            <Text className="text-xs font-semibold text-primary underline">
                              Xem chi tiết điều khoản công bố
                            </Text>
                            <Ionicons
                              name="open-outline"
                              size={14}
                              color={themeColors.primary}
                            />
                          </Pressable>
                        </View>
                      </Pressable>
                      <Text className="font-mono text-[10px] text-muted pl-8">
                        Mã xác thực: {context.terms.hash.slice(0, 16)}…
                      </Text>
                    </View>
                  ) : null}
                  {error ? (
                    <Text className="text-sm text-danger">{error}</Text>
                  ) : null}
                  <View className="flex-row gap-2">
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setStep(2)}
                      className="min-h-12 flex-1 items-center justify-center rounded-xl border border-border"
                    >
                      <Text className="font-bold text-fg">Quay lại</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      disabled={!allAcknowledged || !isTermsSatisfied || saving}
                      onPress={() => void submit()}
                      className="min-h-12 flex-1 items-center justify-center rounded-xl bg-primary disabled:opacity-50"
                    >
                      {saving ? (
                        <ActivityIndicator color={themeColors.onPrimary} />
                      ) : (
                        <Text className="font-bold text-on-primary">
                          Gửi yêu cầu thuê
                        </Text>
                      )}
                    </Pressable>
                  </View>
                </>
              ) : null}
            </ScrollView>
          ) : null}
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
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}): React.ReactElement {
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
  packages: MobileRentalApplicationContext['packages']
  selectedPackageId: string
  onSelect: (packageId: string) => void
}): React.ReactElement {
  return (
    <View className="gap-2">
      <Text className="text-xs font-semibold text-muted">
        Gói thuê đã công bố
      </Text>
      {packages.map(item => {
        const selected = item.packageId === selectedPackageId
        return (
          <Pressable
            key={`${item.packageId}-${item.version}`}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onSelect(item.packageId)}
            className={`rounded-xl border p-3 ${selected ? 'border-primary bg-primary-soft' : 'border-border bg-surface-muted'}`}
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
