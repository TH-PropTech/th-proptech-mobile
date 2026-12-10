import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { Modal, Pressable, Text, View } from 'react-native'
import { themeColors } from '@/shared/config/theme'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'
import {
  CHANGE_REQUEST_CUSTOM_CLAUSES_MAX,
  CHANGE_REQUEST_FIELD_OPTIONS,
  CHANGE_REQUEST_REASON_MAX,
  formatMoneyDigits,
  getChangeFieldLabel,
  isMoneyField,
  parseChangeInput,
  toMoneyDigits,
  type ChangeRequestDraft,
} from './change-request-state'
import { KeyboardSafeView } from '@/shared/ui/keyboard-safe-view'
import { KeyboardAwareScrollView } from '@/shared/ui/keyboard-aware-scroll-view'

interface ChangeRequestSheetProps {
  visible: boolean
  busy: boolean
  error: string | null
  onClose: () => void
  /** Trả `true` khi gửi được, để đóng biểu mẫu. */
  onSubmit: (draft: ChangeRequestDraft) => Promise<boolean>
}

const FIRST_OPTION = CHANGE_REQUEST_FIELD_OPTIONS[0]!

/** Biểu mẫu gửi yêu cầu chỉnh sửa hợp đồng nháp; bên còn lại phải đồng ý thì mới đổi. */
export function ChangeRequestSheet({
  visible,
  busy,
  error,
  onClose,
  onSubmit,
}: ChangeRequestSheetProps): React.ReactElement {
  const [field, setField] = useState(FIRST_OPTION.field)
  const [value, setValue] = useState('')
  const [reason, setReason] = useState('')
  const option =
    CHANGE_REQUEST_FIELD_OPTIONS.find(item => item.field === field) ??
    FIRST_OPTION
  const money = isMoneyField(field)
  const parsed = parseChangeInput(option.kind, value)
  const canSubmit = !busy && parsed !== undefined && reason.trim().length > 0

  const submit = async (): Promise<void> => {
    if (parsed === undefined) return
    const saved = await onSubmit({
      changes: [{ field, after: parsed }],
      reason: reason.trim(),
    })
    if (saved) {
      setValue('')
      setReason('')
      onClose()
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
          <View className="mb-3 flex-row items-start justify-between gap-3">
            <View className="flex-1 gap-1">
              <Text className="font-display text-lg font-bold text-fg">
                Yêu cầu chỉnh sửa hợp đồng
              </Text>
              <Text className="text-xs leading-4 text-muted">
                Bên còn lại phải đồng ý thì nội dung mới được cập nhật. Bạn
                không sửa trực tiếp được hợp đồng.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng biểu mẫu"
              onPress={onClose}
              className="h-11 w-11 items-center justify-center rounded-full bg-surface-muted"
            >
              <Ionicons name="close" size={22} color={themeColors.fg} />
            </Pressable>
          </View>
          <KeyboardAwareScrollView
            bottomOffset={16}
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="gap-4 pb-4"
          >
            <View className="gap-2">
              <Text className="text-xs font-semibold uppercase tracking-wider text-fg">
                Nội dung muốn đổi
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {CHANGE_REQUEST_FIELD_OPTIONS.map(item => {
                  const selected = item.field === field
                  return (
                    <Pressable
                      key={item.field}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      onPress={() => {
                        setField(item.field)
                        setValue('')
                      }}
                      className={`min-h-11 justify-center rounded-full border px-4 ${selected ? 'border-primary bg-primary-soft' : 'border-border bg-surface-muted'}`}
                    >
                      <Text className="text-xs font-semibold text-fg">
                        {getChangeFieldLabel(item.field)}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>
            </View>
            <TextField
              label="Giá trị mới"
              value={money ? formatMoneyDigits(value) : value}
              onChangeText={text =>
                setValue(money ? toMoneyDigits(text) : text)
              }
              placeholder={money ? 'Ví dụ: 5.000.000' : undefined}
              multiline={option.kind === 'text'}
              keyboardType={option.kind === 'number' ? 'numeric' : 'default'}
              maxLength={
                option.kind === 'text'
                  ? CHANGE_REQUEST_CUSTOM_CLAUSES_MAX
                  : undefined
              }
            />
            {option.needsConsent ? (
              <Text className="-mt-2 text-[11px] text-muted">
                Nội dung này ảnh hưởng đến quyền lợi của hai bên nên chỉ đổi khi
                bên được đề nghị đồng ý.
              </Text>
            ) : null}
            <TextField
              label="Lý do"
              value={reason}
              onChangeText={setReason}
              multiline
              maxLength={CHANGE_REQUEST_REASON_MAX}
            />
            {error ? (
              <Text accessibilityRole="alert" className="text-xs text-danger">
                {error}
              </Text>
            ) : null}
            <Button
              loading={busy}
              disabled={!canSubmit}
              onPress={() => void submit()}
              accessibilityLabel="Gửi yêu cầu chỉnh sửa"
            >
              Gửi yêu cầu
            </Button>
          </KeyboardAwareScrollView>
        </View>
      </KeyboardSafeView>
    </Modal>
  )
}
