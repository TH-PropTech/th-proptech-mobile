import React, { useId, useMemo, useState } from 'react'
import { Modal, Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { themeColors } from '@/shared/config/theme'
import { Button } from '@/shared/ui/button'
import { DatePickerField } from '@/shared/ui/date-picker-field'
import { KeyboardSafeView } from '@/shared/ui/keyboard-safe-view'
import { KeyboardAwareScrollView } from '@/shared/ui/keyboard-aware-scroll-view'
import { Notice } from '@/shared/ui/notice'
import { TextField } from '@/shared/ui/text-field'
import type {
  CreateTerminationInput,
  TerminationGround,
  TerminationMode,
} from '../api/termination-api'
import {
  CANCEL_VS_TERMINATE_BASIS,
  TERMINATE_NOT_CANCEL_WARNING,
} from '../lib/cancel-vs-terminate-copy'
import {
  earliestUnilateralDate,
  formatTerminationDate,
  getTerminationModeLabel,
  resolveGroundDisplay,
  TERMINATION_MIN_NOTICE_DAYS,
  TERMINATION_NO_GROUND_CODE,
  TERMINATION_NOTE_MAX,
  toDateInputValue,
} from '../lib/termination-labels'

export interface TerminationWizardProps {
  visible: boolean
  onClose: () => void
  contractId: string
  grounds: TerminationGround[]
  /** Chưa có tiền đặt cọc (đã ký đủ nhưng chưa cọc): không có chuyện mất hay đền cọc. */
  depositRecorded?: boolean
  noticeDays?: number
  onSubmit: (input: CreateTerminationInput) => Promise<boolean>
}

function TerminationWizardForm({
  visible,
  onClose,
  contractId: _contractId,
  grounds,
  depositRecorded = true,
  noticeDays = TERMINATION_MIN_NOTICE_DAYS,
  onSubmit,
}: TerminationWizardProps): React.ReactElement | null {
  const generatedId = useId()
  const now = useMemo(() => new Date(), [])
  const todayStr = useMemo(() => toDateInputValue(now), [now])
  const defaultEarliestUnilateral = useMemo(
    () => earliestUnilateralDate(now, noticeDays),
    [now, noticeDays]
  )

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [mode, setMode] = useState<TerminationMode>('agreement')
  const [groundCode, setGroundCode] = useState<string>('MUTUAL')
  const [reason, setReason] = useState<string>('')
  const [effectiveDate, setEffectiveDate] = useState<string>(todayStr)
  const [consented, setConsented] = useState<boolean>(false)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Server quyết định danh sách theo vai: chủ nhà không có "không nêu căn cứ" (Điều 172
  // khoản 1). "Thỏa thuận" và "không nêu căn cứ" có mục riêng, không lặp trong danh sách.
  const statedGrounds = grounds.filter(
    g => g.code !== 'MUTUAL' && g.code !== TERMINATION_NO_GROUND_CODE
  )
  const offersNoGround = grounds.some(
    g => g.code === TERMINATION_NO_GROUND_CODE
  )

  if (!visible) return null

  const handleSelectMode = (nextMode: TerminationMode): void => {
    setMode(nextMode)
    setErrorMsg(null)
    if (nextMode === 'agreement') {
      setGroundCode('MUTUAL')
      setEffectiveDate(todayStr)
    } else {
      const firstGround =
        statedGrounds[0]?.code ??
        (offersNoGround ? TERMINATION_NO_GROUND_CODE : '')
      setGroundCode(firstGround)
      setEffectiveDate(defaultEarliestUnilateral)
    }
  }

  const validateStep2 = (): boolean => {
    setErrorMsg(null)
    const trimmedReason = reason.trim()
    if (!trimmedReason) {
      setErrorMsg('Vui lòng nhập lý do chấm dứt hợp đồng.')
      return false
    }
    if (trimmedReason.length > TERMINATION_NOTE_MAX) {
      setErrorMsg(`Lý do không được vượt quá ${TERMINATION_NOTE_MAX} ký tự.`)
      return false
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate)) {
      setErrorMsg(
        'Ngày hiệu lực phải đúng định dạng năm-tháng-ngày, ví dụ 2026-12-31.'
      )
      return false
    }

    if (mode === 'unilateral') {
      if (effectiveDate < defaultEarliestUnilateral) {
        setErrorMsg(
          `Ngày chấm dứt phải sau ít nhất ${Math.max(noticeDays, TERMINATION_MIN_NOTICE_DAYS)} ngày báo trước (sớm nhất là ${defaultEarliestUnilateral}).`
        )
        return false
      }
    } else {
      if (effectiveDate < todayStr) {
        setErrorMsg('Ngày chấm dứt không được trước ngày hôm nay.')
        return false
      }
    }

    return true
  }

  const handleNext = (): void => {
    if (step === 1) {
      setStep(2)
      return
    }
    if (step === 2) {
      if (!validateStep2()) return
      setStep(3)
    }
  }

  const handleBack = (): void => {
    setErrorMsg(null)
    if (step === 3) setStep(2)
    else if (step === 2) setStep(1)
  }

  const handleSubmit = async (): Promise<void> => {
    if (!consented || submitting) return
    setSubmitting(true)
    setErrorMsg(null)
    try {
      const input: CreateTerminationInput = {
        mode,
        groundCode,
        reason: reason.trim(),
        effectiveDate,
        idempotencyKey: `term-${Date.now()}-${generatedId}`,
        confirmSignature: true,
      }
      const ok = await onSubmit(input)
      if (ok) {
        onClose()
      }
    } catch (cause: unknown) {
      setErrorMsg(
        cause instanceof Error ? cause.message : 'Không gửi được yêu cầu.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const groundDisplay = resolveGroundDisplay(groundCode, grounds)
  const isNoGround = groundCode === TERMINATION_NO_GROUND_CODE

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardSafeView className="flex-1 justify-end bg-black/50">
        <View className="max-h-[90%] rounded-t-3xl border-t border-border bg-surface p-5">
          {/* Header */}
          <View className="flex-row items-center justify-between border-b border-border pb-3">
            <View>
              <Text className="text-[11px] font-bold uppercase tracking-wider text-muted">
                Bước {step} / 3
              </Text>
              <Text className="font-display text-base font-bold text-fg">
                {step === 1 && 'Chọn phương thức chấm dứt'}
                {step === 2 && 'Căn cứ & Ngày hiệu lực'}
                {step === 3 && 'Xác nhận & gửi'}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng biểu mẫu"
              onPress={onClose}
              className="min-h-11 min-w-11 items-center justify-center rounded-full p-2"
            >
              <Ionicons name="close" size={22} color={themeColors.fg} />
            </Pressable>
          </View>

          {/* Body */}
          <KeyboardAwareScrollView
            bottomOffset={16}
            keyboardShouldPersistTaps="handled"
            className="my-3"
          >
            {errorMsg ? (
              <View className="mb-3">
                <Notice title="Thông báo" message={errorMsg} variant="danger" />
              </View>
            ) : null}

            {step === 1 ? (
              <View className="gap-3">
                <Text
                  testID="terminate-not-cancel-warning"
                  className="rounded-lg border border-warning/40 p-3 text-xs text-fg"
                >
                  {TERMINATE_NOT_CANCEL_WARNING} {CANCEL_VS_TERMINATE_BASIS}
                </Text>
                <Text className="text-xs text-muted">
                  Vui lòng chọn phương thức chấm dứt hợp đồng phù hợp với tình
                  huống thực tế:
                </Text>

                {/* Option 1: Agreement */}
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ selected: mode === 'agreement' }}
                  accessibilityLabel="Thỏa thuận chấm dứt"
                  onPress={() => handleSelectMode('agreement')}
                  className={`min-h-11 rounded-2xl border p-4 ${
                    mode === 'agreement'
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-surface'
                  }`}
                >
                  <View className="flex-row items-center gap-3">
                    <Ionicons
                      name={
                        mode === 'agreement'
                          ? 'radio-button-on'
                          : 'radio-button-off'
                      }
                      size={20}
                      color={
                        mode === 'agreement'
                          ? themeColors.primary
                          : themeColors.muted
                      }
                    />
                    <View className="flex-1">
                      <Text className="font-bold text-sm text-fg">
                        Thỏa thuận chấm dứt
                      </Text>
                      <Text className="text-xs text-muted mt-1 leading-4">
                        Luật Nhà ở 2023 Điều 171 khoản 2 điểm b. Hai bên cùng
                        thống nhất ngày kết thúc. Bên còn lại cần xác nhận đồng
                        ý.
                      </Text>
                    </View>
                  </View>
                </Pressable>

                {/* Option 2: Unilateral */}
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ selected: mode === 'unilateral' }}
                  accessibilityLabel="Thông báo đơn phương chấm dứt"
                  onPress={() => handleSelectMode('unilateral')}
                  className={`min-h-11 rounded-2xl border p-4 ${
                    mode === 'unilateral'
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-surface'
                  }`}
                >
                  <View className="flex-row items-center gap-3">
                    <Ionicons
                      name={
                        mode === 'unilateral'
                          ? 'radio-button-on'
                          : 'radio-button-off'
                      }
                      size={20}
                      color={
                        mode === 'unilateral'
                          ? themeColors.primary
                          : themeColors.muted
                      }
                    />
                    <View className="flex-1">
                      <Text className="font-bold text-sm text-fg">
                        Thông báo đơn phương chấm dứt
                      </Text>
                      <Text className="text-xs text-muted mt-1 leading-4">
                        Luật Nhà ở 2023 Điều 172. Gửi thông báo có báo trước tối
                        thiểu{' '}
                        {Math.max(noticeDays, TERMINATION_MIN_NOTICE_DAYS)}{' '}
                        ngày. Bên nhận không có quyền chặn việc chấm dứt.
                      </Text>
                    </View>
                  </View>
                </Pressable>
              </View>
            ) : null}

            {step === 2 ? (
              <View className="gap-4">
                {mode === 'unilateral' ? (
                  <View className="gap-2">
                    <Text className="text-xs font-bold uppercase tracking-wider text-muted">
                      Căn cứ đơn phương chấm dứt
                    </Text>

                    {statedGrounds.map(g => (
                      <Pressable
                        key={g.code}
                        accessibilityRole="radio"
                        accessibilityLabel={g.citation}
                        accessibilityState={{ selected: groundCode === g.code }}
                        onPress={() => setGroundCode(g.code)}
                        className={`min-h-11 rounded-xl border p-3 ${
                          groundCode === g.code
                            ? 'border-primary bg-primary/5'
                            : 'border-border bg-surface'
                        }`}
                      >
                        <View className="flex-row items-start gap-2">
                          <Ionicons
                            name={
                              groundCode === g.code
                                ? 'radio-button-on'
                                : 'radio-button-off'
                            }
                            size={18}
                            color={
                              groundCode === g.code
                                ? themeColors.primary
                                : themeColors.muted
                            }
                          />
                          <View className="flex-1">
                            <Text className="text-xs font-bold text-fg">
                              {g.citation}
                            </Text>
                            <Text className="text-xs text-muted mt-0.5">
                              {g.description}
                            </Text>
                          </View>
                        </View>
                      </Pressable>
                    ))}

                    {/* Option: No stated ground — chỉ khách thuê */}
                    {offersNoGround ? (
                      <Pressable
                        accessibilityRole="radio"
                        accessibilityLabel="Không nêu căn cứ (tự nguyện đơn phương)"
                        accessibilityState={{
                          selected: groundCode === TERMINATION_NO_GROUND_CODE,
                        }}
                        onPress={() =>
                          setGroundCode(TERMINATION_NO_GROUND_CODE)
                        }
                        className={`min-h-11 rounded-xl border p-3 ${
                          groundCode === TERMINATION_NO_GROUND_CODE
                            ? 'border-primary bg-primary/5'
                            : 'border-border bg-surface'
                        }`}
                      >
                        <View className="flex-row items-start gap-2">
                          <Ionicons
                            name={
                              groundCode === TERMINATION_NO_GROUND_CODE
                                ? 'radio-button-on'
                                : 'radio-button-off'
                            }
                            size={18}
                            color={
                              groundCode === TERMINATION_NO_GROUND_CODE
                                ? themeColors.primary
                                : themeColors.muted
                            }
                          />
                          <View className="flex-1">
                            <Text className="text-xs font-bold text-fg">
                              Không nêu căn cứ (tự nguyện đơn phương)
                            </Text>
                            <Text className="text-xs text-muted mt-0.5">
                              Chấm dứt tự nguyện không thuộc các căn cứ quy định
                              tại Điều 172 Luật Nhà ở 2023.
                            </Text>
                          </View>
                        </View>
                      </Pressable>
                    ) : (
                      <Text className="text-xs text-muted">
                        Chưa có căn cứ theo luật? Hãy gửi đề nghị thỏa thuận
                        chấm dứt để hai bên tự thương lượng.
                      </Text>
                    )}
                  </View>
                ) : (
                  <View className="rounded-xl border border-border bg-surface-muted p-3">
                    <Text className="text-xs font-bold text-fg">
                      Căn cứ: Luật Nhà ở 2023 Điều 171 khoản 2 điểm b
                    </Text>
                    <Text className="text-xs text-muted mt-1">
                      Hai bên thỏa thuận chấm dứt hợp đồng thuê căn hộ.
                    </Text>
                  </View>
                )}

                <TextField
                  label="Lý do chi tiết"
                  placeholder="Nhập lý do cụ thể gửi người nhận..."
                  value={reason}
                  onChangeText={setReason}
                  multiline
                  hint={`${reason.length} / ${TERMINATION_NOTE_MAX} ký tự`}
                />

                <DatePickerField
                  label="Ngày hiệu lực chấm dứt"
                  value={effectiveDate}
                  onChange={setEffectiveDate}
                  minDate={
                    mode === 'unilateral' ? defaultEarliestUnilateral : todayStr
                  }
                  hint={
                    mode === 'unilateral'
                      ? `Báo trước tối thiểu ${Math.max(noticeDays, TERMINATION_MIN_NOTICE_DAYS)} ngày (sớm nhất: ${formatTerminationDate(defaultEarliestUnilateral)})`
                      : `Không trước ngày hôm nay (${formatTerminationDate(todayStr)})`
                  }
                />
              </View>
            ) : null}

            {step === 3 ? (
              <View className="gap-4">
                {/* Summary Card */}
                <View className="gap-2 rounded-2xl border border-border bg-surface-muted p-4">
                  <Text className="text-xs font-bold uppercase tracking-wider text-muted">
                    Thông tin chấm dứt
                  </Text>
                  <View className="flex-row justify-between py-1 border-b border-border/50">
                    <Text className="text-xs text-muted">Phương thức:</Text>
                    <Text className="text-xs font-bold text-fg">
                      {getTerminationModeLabel(mode)}
                    </Text>
                  </View>
                  <View className="py-1 border-b border-border/50">
                    <Text className="text-xs text-muted">Căn cứ:</Text>
                    <Text className="text-xs font-bold text-fg mt-0.5">
                      {groundDisplay.citation}
                    </Text>
                    <Text className="text-xs text-muted">
                      {groundDisplay.description}
                    </Text>
                  </View>
                  <View className="flex-row justify-between py-1 border-b border-border/50">
                    <Text className="text-xs text-muted">Ngày hiệu lực:</Text>
                    <Text className="text-xs font-bold text-fg">
                      {formatTerminationDate(effectiveDate)}
                    </Text>
                  </View>
                  <View className="py-1">
                    <Text className="text-xs text-muted">Lý do:</Text>
                    <Text className="text-xs text-fg mt-0.5">{reason}</Text>
                  </View>
                </View>

                {/* Important Legal Warning if no stated ground */}
                {isNoGround ? (
                  <Notice
                    variant="warning"
                    title="Cảnh báo hậu quả pháp lý"
                    message={
                      depositRecorded
                        ? 'Theo Điều 328 khoản 2 và Điều 428 Bộ luật Dân sự 2015, đơn phương chấm dứt hợp đồng mà không có căn cứ luật định có thể dẫn đến việc mất toàn bộ tiền đặt cọc và phải bồi thường thiệt hại cho bên còn lại.'
                        : 'Hợp đồng đã được hai bên ký nên đã giao kết. Vì chưa có khoản tiền đặt cọc nên không có việc mất hay đền cọc (khoản 2 Điều 328), nhưng theo Điều 428 Bộ luật Dân sự 2015, đơn phương chấm dứt không nêu căn cứ luật định vẫn có thể phải bồi thường thiệt hại cho bên còn lại.'
                    }
                  />
                ) : null}

                {/* Consent Checkbox */}
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityLabel="Xác nhận gửi thông báo chấm dứt"
                  accessibilityState={{ checked: consented }}
                  onPress={() => setConsented(prev => !prev)}
                  className="min-h-11 flex-row items-start gap-3 rounded-xl border border-border bg-surface p-3"
                >
                  <Ionicons
                    name={consented ? 'checkbox' : 'square-outline'}
                    size={20}
                    color={consented ? themeColors.primary : themeColors.muted}
                  />
                  <Text className="flex-1 text-xs text-fg leading-5">
                    Tôi xác nhận thông tin trên là chính xác và đồng ý gửi văn
                    bản chấm dứt hợp đồng qua hệ thống.
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </KeyboardAwareScrollView>

          {/* Sticky Footer */}
          <View className="mt-2 flex-row gap-2 border-t border-border pt-3">
            {step > 1 ? (
              <Button
                variant="secondary"
                onPress={handleBack}
                disabled={submitting}
                className="flex-1"
                accessibilityLabel="Quay lại bước trước"
                icon={
                  <Ionicons
                    name="arrow-back"
                    size={16}
                    color={themeColors.fg}
                  />
                }
              >
                Quay lại
              </Button>
            ) : (
              <Button
                variant="secondary"
                onPress={onClose}
                disabled={submitting}
                className="flex-1"
                accessibilityLabel="Hủy và đóng"
              >
                Hủy
              </Button>
            )}

            {step < 3 ? (
              <Button
                variant="primary"
                onPress={handleNext}
                className="flex-1"
                accessibilityLabel="Tiếp tục"
                icon={
                  <Ionicons
                    name="arrow-forward"
                    size={16}
                    color={themeColors.onPrimary}
                  />
                }
              >
                Tiếp tục
              </Button>
            ) : (
              <Button
                variant="primary"
                onPress={() => void handleSubmit()}
                disabled={!consented || submitting}
                loading={submitting}
                className="flex-1"
                accessibilityLabel="Xác nhận và gửi"
                icon={
                  <Ionicons
                    name="checkmark"
                    size={16}
                    color={themeColors.onPrimary}
                  />
                }
              >
                Xác nhận & Gửi
              </Button>
            )}
          </View>
        </View>
      </KeyboardSafeView>
    </Modal>
  )
}

/** Gỡ hẳn form khi đóng để mở lại luôn bắt đầu từ bước 1, không giữ ô xác nhận đã tích. */
export function TerminationWizard(
  props: TerminationWizardProps
): React.ReactElement | null {
  return props.visible ? <TerminationWizardForm {...props} /> : null
}
