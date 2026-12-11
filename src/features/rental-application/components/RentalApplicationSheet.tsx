import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native'
import { themeColors } from '@/shared/config/theme'
import {
  createRentalApplicationMobile,
  getAcceptedTermsFields,
  getFeeFields,
  getTenantServiceFee,
  getDefaultRentalExecutionPolicy,
  getLegacyRentalPackages,
  getMobileRentalApplicationContextMessage,
  getRentalApplicationContextMobile,
  getRentalExecutionPolicies,
  getRentalExecutionStrategyLabel,
  getSelectableRentalPackages,
  isCurrentRentalExecutionPolicySelection,
  isCurrentRentalPackageSelection,
  type MobileRentalExecutionPolicyRef,
  type MobileRentalApplicationContext,
} from '../api/rental-application-api'
import {
  getRentalApplicationErrorMessage,
  LISTING_EXPIRED_MESSAGE,
} from '../api/rental-application-errors'
import { ExecutionPolicySummary } from './execution-policy-summary'
import { FEE_PROMO_NOTE } from '@/shared/lib/fee-promo-note'
import { TermsConsentCheckbox } from './terms-consent-checkbox'
import { getRentalApplicationSheetMode } from './rental-application-sheet-state'
import { MoveInDatePicker } from './MoveInDatePicker'
import { RentalOptionalDetails } from './RentalOptionalDetails'
import {
  buildOptionalApplicationFields,
  DEFAULT_MOVE_IN_LABEL,
  getNotesMaxLength,
  INITIAL_RENTAL_DETAILS,
  OCCUPATION_MAX_LENGTH,
  resolveOccupantLimit,
  validateRentalDetails,
  type RentalDetails,
  type RentalDetailsErrors,
} from './rental-application-details'
import { KeyboardSafeView } from '@/shared/ui/keyboard-safe-view'
import { KeyboardAwareScrollView } from '@/shared/ui/keyboard-aware-scroll-view'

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
  const router = useRouter()
  const [context, setContext] = useState<MobileRentalApplicationContext | null>(
    null
  )
  const [step, setStep] = useState<Step>(1)
  const [details, setDetails] = useState<RentalDetails>(INITIAL_RENTAL_DETAILS)
  const [selectedPackageId, setSelectedPackageId] = useState('')
  const [selectedExecutionPolicy, setSelectedExecutionPolicy] =
    useState<MobileRentalExecutionPolicyRef | null>(null)
  const [acknowledged, setAcknowledged] = useState<string[]>([])
  const [executionPolicyAccepted, setExecutionPolicyAccepted] = useState(false)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [feeAcknowledged, setFeeAcknowledged] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [submittedExecutionPolicy, setSubmittedExecutionPolicy] =
    useState<MobileRentalExecutionPolicyRef | null>(null)

  const requestIdRef = useRef(0)

  const loadContext = useCallback(async (): Promise<void> => {
    const requestId = ++requestIdRef.current
    const result = await getRentalApplicationContextMobile(apartmentId)
    // A stale response (superseded by a newer request) must never overwrite
    // context, selectedPackageId or policy defaults.
    if (requestIdRef.current !== requestId) return
    setContext(result)
    const first = getSelectableRentalPackages(result.packages)[0]
    setSelectedPackageId(first?.packageId ?? '')
    setSelectedExecutionPolicy(getDefaultRentalExecutionPolicy(first))
    setExecutionPolicyAccepted(false)
    setTermsAccepted(false)
    setFeeAcknowledged(false)
  }, [apartmentId])

  const refreshContext = useCallback((): void => {
    setLoading(true)
    setError(null)
    setStep(1)
    void loadContext()
      .catch(loadError =>
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'Không thể tải điều kiện thuê'
        )
      )
      .finally(() => setLoading(false))
  }, [loadContext])

  useEffect(() => {
    if (!visible) {
      setSubmitted(false)
      setSubmittedExecutionPolicy(null)
      setError(null)
      return
    }
    setLoading(true)
    setStep(1)
    void loadContext()
      .catch(loadError =>
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'Không thể tải điều kiện thuê'
        )
      )
      .finally(() => setLoading(false))
  }, [loadContext, visible])

  const activePackages = useMemo(
    () => getSelectableRentalPackages(context?.packages ?? []),
    [context]
  )
  const legacyPackages = useMemo(
    () => getLegacyRentalPackages(context?.packages ?? []),
    [context]
  )
  const canApply =
    getRentalApplicationSheetMode(context, activePackages.length) === 'ready'
  const selectedPackage = activePackages.find(
    item => item.packageId === selectedPackageId
  )
  const executionPolicies = useMemo(
    () => getRentalExecutionPolicies(selectedPackage),
    [selectedPackage]
  )
  const policySelectionReady =
    executionPolicies.length === 0 || selectedExecutionPolicy !== null
  const requiredIds =
    context?.disclosure.items
      .filter(item => item.required)
      .map(item => item.id) ?? []
  const allAcknowledged = requiredIds.every(id => acknowledged.includes(id))
  const termsReady = !context?.terms || termsAccepted
  const tenantServiceFee = getTenantServiceFee(selectedPackage)
  const feeReady = tenantServiceFee === null || feeAcknowledged
  const step1Config = context?.flowProfile?.steps?.step1
  const allowNotes = step1Config?.allowNotes ?? true
  const detailErrors = useMemo(
    () => validateRentalDetails(details, step1Config, context?.maxOccupants),
    [details, step1Config, context?.maxOccupants]
  )
  // Ô bắt buộc còn trống chỉ khoá nút; lỗi chỉ hiện khi đã nhập sai.
  const {
    moveInDate: moveInError,
    occupation: occupationError,
    ...otherErrors
  } = detailErrors
  const visibleErrors: RentalDetailsErrors = {
    ...otherErrors,
    ...(details.moveInDate && moveInError ? { moveInDate: moveInError } : {}),
    ...(details.occupation.trim() && occupationError
      ? { occupation: occupationError }
      : {}),
  }
  const occupantLimit = resolveOccupantLimit(
    step1Config?.maxOccupants,
    context?.maxOccupants
  )
  const canContinue = Boolean(
    context?.enabled &&
    context?.eligible &&
    selectedPackage &&
    Object.keys(detailErrors).length === 0
  )
  const patchDetails = useCallback(
    (patch: Partial<RentalDetails>): void =>
      setDetails(current => ({ ...current, ...patch })),
    []
  )

  const handlePackageSelect = useCallback(
    (packageId: string): void => {
      const nextPackage = activePackages.find(
        item => item.packageId === packageId
      )
      setSelectedPackageId(packageId)
      setSelectedExecutionPolicy(getDefaultRentalExecutionPolicy(nextPackage))
      setExecutionPolicyAccepted(false)
      setFeeAcknowledged(false)
    },
    [activePackages]
  )

  const submit = async (): Promise<void> => {
    if (
      !context ||
      !selectedPackage ||
      !canContinue ||
      !allAcknowledged ||
      !termsReady ||
      !feeReady ||
      !policySelectionReady ||
      (selectedExecutionPolicy !== null && !executionPolicyAccepted)
    )
      return
    setSaving(true)
    setError(null)
    try {
      const latestContext = await getRentalApplicationContextMobile(apartmentId)
      setContext(latestContext)
      const latestPackage = getSelectableRentalPackages(
        latestContext.packages
      ).find(
        item =>
          item.packageId === selectedPackage.packageId &&
          item.version === selectedPackage.version
      )
      if (
        !isCurrentRentalPackageSelection(
          latestContext,
          selectedPackage.packageId,
          selectedPackage.version
        ) ||
        !isCurrentRentalExecutionPolicySelection(
          latestPackage,
          selectedExecutionPolicy
        )
      ) {
        const first = getSelectableRentalPackages(latestContext.packages)[0]
        setSelectedPackageId(first?.packageId ?? '')
        setSelectedExecutionPolicy(getDefaultRentalExecutionPolicy(first))
        setExecutionPolicyAccepted(false)
        setFeeAcknowledged(false)
        setStep(2)
        setError(
          getMobileRentalApplicationContextMessage(
            latestContext,
            getSelectableRentalPackages(latestContext.packages).length,
            getLegacyRentalPackages(latestContext.packages).length
          )
        )
        return
      }
      await createRentalApplicationMobile({
        apartmentId,
        packageId: selectedPackage.packageId,
        packageVersion: selectedPackage.version,
        occupants: details.occupants,
        moveInDate: details.moveInDate,
        occupation: details.occupation.trim(),
        hasPets: details.hasPets,
        ...buildOptionalApplicationFields(details, allowNotes),
        ...getFeeFields(latestPackage, feeAcknowledged),
        disclosureVersion: latestContext.disclosure.version,
        acknowledgedDisclosureIds: acknowledged,
        ...(selectedExecutionPolicy ? { selectedExecutionPolicy } : {}),
        ...getAcceptedTermsFields(latestContext),
      })
      setSubmitted(true)
      setSubmittedExecutionPolicy(selectedExecutionPolicy)
    } catch (submitError) {
      setError(getRentalApplicationErrorMessage(submitError))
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
      <KeyboardSafeView className="flex-1 justify-end bg-black/50">
        <View className="max-h-[90%] rounded-t-3xl bg-surface p-5">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="font-display text-lg font-bold text-fg">
              Gửi hồ sơ thuê căn hộ
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng đăng ký thuê"
              onPress={onClose}
              className="h-11 w-11 items-center justify-center rounded-full bg-surface-muted"
            >
              <Ionicons name="close" size={22} color={themeColors.fg} />
            </Pressable>
          </View>
          {loading ? <ActivityIndicator color={themeColors.primary} /> : null}
          {error && !context ? (
            <View accessibilityRole="alert" className="gap-2">
              <Text className="text-sm text-danger">{error}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Thử lại tải điều kiện thuê"
                onPress={refreshContext}
                className="self-start rounded-lg border border-danger/30 px-3 py-2"
              >
                <Text className="text-xs font-bold text-danger">Thử lại</Text>
              </Pressable>
            </View>
          ) : null}
          {!loading &&
          context &&
          (!context.enabled ||
            !context.eligible ||
            activePackages.length === 0) ? (
            <Text className="text-sm text-muted">
              {!context.enabled
                ? 'Luồng đăng ký thuê đang tạm bảo trì.'
                : context.reasonCode === 'LISTING_EXPIRED'
                  ? LISTING_EXPIRED_MESSAGE
                  : 'Căn hộ chưa đủ điều kiện nhận yêu cầu thuê.'}
            </Text>
          ) : null}
          {legacyPackages.length > 0 ? (
            <View
              accessibilityLabel="Gói legacy một tháng chỉ đọc"
              className="gap-2 rounded-xl border border-border bg-surface-muted p-3"
            >
              <View className="flex-row items-center gap-2">
                <Ionicons
                  name="information-circle-outline"
                  size={18}
                  color={themeColors.muted}
                />
                <Text className="flex-1 text-sm font-bold text-fg">
                  Gói 1 tháng legacy
                </Text>
              </View>
              <Text className="text-xs text-muted">
                Gói lịch sử chỉ được xem để đối chiếu; không dùng cho đơn thuê
                mới.
              </Text>
            </View>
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
              <View className="mt-3 w-full flex-row gap-3">
                <Pressable
                  onPress={onClose}
                  className="flex-1 items-center justify-center rounded-xl border border-border bg-surface px-4 py-3 active:opacity-80"
                >
                  <Text className="font-semibold text-fg">Đóng</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    onClose()
                    router.push('/(tabs)/journey')
                  }}
                  className="flex-1 items-center justify-center rounded-xl bg-primary px-4 py-3 active:opacity-90"
                >
                  <Text className="font-semibold text-white">
                    Xem hồ sơ thuê
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : null}
          {submitted && submittedExecutionPolicy ? (
            <ExecutionPolicySummary policy={submittedExecutionPolicy} />
          ) : null}
          {!loading && context && canApply && !submitted ? (
            <KeyboardAwareScrollView
              bottomOffset={16}
              keyboardShouldPersistTaps="handled"
              contentContainerClassName="gap-4"
            >
              <Text className="text-xs font-semibold text-muted">
                Bước {step}/3
              </Text>
              {step === 1 ? (
                <>
                  <NumberField
                    label="Số người ở"
                    value={details.occupants}
                    min={step1Config?.minOccupants ?? 1}
                    max={occupantLimit.max}
                    hint={
                      occupantLimit.fromApartment
                        ? `Căn hộ này cho phép tối đa ${occupantLimit.max} người ở.`
                        : undefined
                    }
                    error={visibleErrors.occupants}
                    onChange={occupants => patchDetails({ occupants })}
                  />
                  <MoveInDatePicker
                    label={
                      step1Config?.moveInDateLabel?.trim() ||
                      DEFAULT_MOVE_IN_LABEL
                    }
                    value={details.moveInDate}
                    onChange={moveInDate => patchDetails({ moveInDate })}
                  />
                  <FieldError text={visibleErrors.moveInDate} />
                  <TextField
                    label="Nghề nghiệp"
                    value={details.occupation}
                    placeholder="Nhập nghề nghiệp"
                    maxLength={OCCUPATION_MAX_LENGTH}
                    error={visibleErrors.occupation}
                    onChange={occupation => patchDetails({ occupation })}
                  />
                  <View className="flex-row items-center justify-between rounded-xl border border-border p-3">
                    <Text className="text-sm text-fg">Có vật nuôi</Text>
                    <Switch
                      value={details.hasPets}
                      onValueChange={hasPets => patchDetails({ hasPets })}
                      trackColor={{ true: themeColors.primary }}
                    />
                  </View>
                  {allowNotes ? (
                    <TextField
                      label="Ghi chú (không bắt buộc)"
                      value={details.notes}
                      placeholder="Thông tin cần trao đổi thêm"
                      multiline
                      maxLength={getNotesMaxLength(step1Config)}
                      error={visibleErrors.notes}
                      onChange={notes => patchDetails({ notes })}
                    />
                  ) : null}
                  <RentalOptionalDetails
                    details={details}
                    errors={visibleErrors}
                    onChange={patchDetails}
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
                  {!canContinue ? (
                    <Text className="text-xs text-muted">
                      Chọn ngày dọn vào và nhập nghề nghiệp để tiếp tục.
                    </Text>
                  ) : null}
                </>
              ) : null}
              {step === 2 ? (
                <>
                  <RentalPackageSelector
                    packages={activePackages}
                    selectedPackageId={selectedPackageId}
                    onSelect={handlePackageSelect}
                  />
                  <RentalExecutionPolicySelector
                    policies={executionPolicies}
                    selectedPolicy={selectedExecutionPolicy}
                    onSelect={policy => {
                      setSelectedExecutionPolicy(policy)
                      setExecutionPolicyAccepted(false)
                    }}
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
                      disabled={!selectedPackage || !policySelectionReady}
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
                  <ExecutionPolicySummary policy={selectedExecutionPolicy} />
                  {selectedExecutionPolicy ? (
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityLabel="Xác nhận thứ tự ký và đặt cọc"
                      accessibilityState={{ checked: executionPolicyAccepted }}
                      onPress={() =>
                        setExecutionPolicyAccepted(current => !current)
                      }
                      className="flex-row gap-2"
                    >
                      <Ionicons
                        name={
                          executionPolicyAccepted
                            ? 'checkbox'
                            : 'square-outline'
                        }
                        size={22}
                        color={themeColors.primary}
                      />
                      <Text className="flex-1 text-sm text-fg">
                        Tôi xác nhận thứ tự cọc/ký, điều kiện hiệu lực và quy
                        tắc hoàn/hủy theo phương án đã chọn.
                      </Text>
                    </Pressable>
                  ) : null}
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
                  {tenantServiceFee !== null ? (
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityLabel="Xác nhận phí dịch vụ nền tảng"
                      accessibilityState={{ checked: feeAcknowledged }}
                      onPress={() => setFeeAcknowledged(current => !current)}
                      className="flex-row gap-2"
                    >
                      <Ionicons
                        name={feeAcknowledged ? 'checkbox' : 'square-outline'}
                        size={22}
                        color={themeColors.primary}
                      />
                      <Text className="flex-1 text-sm text-fg">
                        Tôi đã xem và đồng ý phí dịch vụ nền tảng{' '}
                        {formatMoney(tenantServiceFee)} đ (đã gồm VAT) áp dụng
                        cho khách thuê.
                      </Text>
                    </Pressable>
                  ) : null}
                  {tenantServiceFee !== null ? (
                    <Text className="-mt-2 pl-8 text-[11px] leading-4 text-muted">
                      {FEE_PROMO_NOTE}
                    </Text>
                  ) : null}
                  {context.terms ? (
                    <TermsConsentCheckbox
                      terms={context.terms}
                      checked={termsAccepted}
                      onToggle={() => setTermsAccepted(current => !current)}
                    />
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
                      disabled={
                        !allAcknowledged ||
                        !termsReady ||
                        !feeReady ||
                        !policySelectionReady ||
                        (selectedExecutionPolicy !== null &&
                          !executionPolicyAccepted) ||
                        saving
                      }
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
            </KeyboardAwareScrollView>
          ) : null}
        </View>
      </KeyboardSafeView>
    </Modal>
  )
}

function FieldError({
  text,
}: {
  text?: string | undefined
}): React.ReactElement | null {
  return text ? (
    <Text accessibilityRole="alert" className="text-xs text-danger">
      {text}
    </Text>
  ) : null
}

function TextField({
  label,
  value,
  placeholder,
  multiline = false,
  maxLength,
  error,
  onChange,
}: {
  label: string
  value: string
  placeholder: string
  multiline?: boolean
  maxLength?: number
  error?: string | undefined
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
        maxLength={maxLength}
        onChangeText={onChange}
        className="min-h-12 rounded-xl border border-border bg-surface-muted px-3 text-sm text-fg"
      />
      <FieldError text={error} />
    </View>
  )
}

function NumberField({
  label,
  value,
  min,
  max,
  hint,
  error,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  hint?: string | undefined
  error?: string | undefined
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
      {hint ? <Text className="text-xs text-muted">{hint}</Text> : null}
      <FieldError text={error} />
    </View>
  )
}

function RentalExecutionPolicySelector({
  policies,
  selectedPolicy,
  onSelect,
}: {
  policies: MobileRentalExecutionPolicyRef[]
  selectedPolicy: MobileRentalExecutionPolicyRef | null
  onSelect: (policy: MobileRentalExecutionPolicyRef) => void
}): React.ReactElement {
  if (policies.length === 0) {
    return (
      <View className="rounded-xl border border-border bg-surface-muted p-3">
        <Text className="text-xs text-muted">
          Thứ tự ký và đặt cọc sẽ theo cấu hình đã công bố của gói thuê.
        </Text>
      </View>
    )
  }

  return (
    <View className="gap-2">
      <Text className="text-xs font-semibold text-muted">
        Chọn thứ tự thực hiện hợp đồng
      </Text>
      {policies.map(policy => {
        const selected =
          selectedPolicy?.policyId === policy.policyId &&
          selectedPolicy.version === policy.version &&
          selectedPolicy.contentHash === policy.contentHash
        return (
          <Pressable
            key={`${policy.policyId}-${policy.version}`}
            accessibilityRole="radio"
            accessibilityLabel={`${getRentalExecutionStrategyLabel(policy.strategy)}, phiên bản ${policy.version}`}
            accessibilityState={{ selected }}
            onPress={() => onSelect(policy)}
            className={`rounded-xl border p-3 ${selected ? 'border-primary bg-primary-soft' : 'border-border bg-surface-muted'}`}
          >
            <View className="flex-row items-center gap-2">
              <Ionicons
                name={
                  policy.strategy === 'DEPOSIT_FIRST'
                    ? 'wallet-outline'
                    : 'create-outline'
                }
                size={18}
                color={themeColors.primary}
              />
              <Text className="flex-1 text-sm font-bold text-fg">
                {getRentalExecutionStrategyLabel(policy.strategy)}
              </Text>
            </View>
            <Text className="mt-1 text-xs text-muted">
              Phiên bản {policy.version}
            </Text>
          </Pressable>
        )
      })}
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
            accessibilityLabel={`${item.durationMonths} tháng, tiền thuê ${formatMoney(item.monthlyRent)} đồng mỗi tháng`}
            accessibilityState={{ selected }}
            onPress={() => onSelect(item.packageId)}
            className={`rounded-xl border p-3 ${selected ? 'border-primary bg-primary-soft' : 'border-border bg-surface-muted'}`}
          >
            <Text className="text-sm font-bold text-fg">
              {item.durationMonths} tháng · {formatMoney(item.monthlyRent)}{' '}
              đ/tháng
            </Text>
            <Text className="mt-1 text-xs text-muted">
              Tiền cọc dự kiến {formatMoney(item.resolvedDepositAmount)} đ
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
