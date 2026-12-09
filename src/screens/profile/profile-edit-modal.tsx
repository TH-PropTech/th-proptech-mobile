import React, { useState } from 'react'
import {
  Alert,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
  ActivityIndicator,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { apiClient, ApiClientError } from '@/shared/api/api-client'
import { themeColors } from '@/shared/config/theme'
import { KeyboardSafeView } from '@/shared/ui/keyboard-safe-view'

const VN_PHONE_REGEX = /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/
// Giữ đồng bộ với backend (update-user-profile.dto.ts) và web (profile-edit-form.tsx)
export const FULL_NAME_MIN_LENGTH = 2
export const FULL_NAME_MAX_LENGTH = 100

export type ProfileField = 'fullName' | 'phone'
export type FieldErrors = Partial<Record<ProfileField, string>>
export interface ProfilePayload {
  fullName?: string
  phone?: string
}

// Kiểm tra định dạng số điện thoại Việt Nam chuẩn (10 số, đầu 03, 05, 07, 08, 09 hoặc +84)
export function isValidVietnamPhone(phone: string): boolean {
  if (!phone.trim()) return true // Không bắt buộc nếu để trống
  return VN_PHONE_REGEX.test(phone.trim().replace(/\s+/g, ''))
}

/** Kiểm tra họ tên 2–100 ký tự và SĐT (không cho xóa trống số đang có). */
export function validateProfile(
  fullName: string,
  phone: string,
  hadPhone: boolean
): FieldErrors {
  const name = fullName.trim()
  const tel = phone.trim()
  const errors: FieldErrors = {}
  if (
    name.length < FULL_NAME_MIN_LENGTH ||
    name.length > FULL_NAME_MAX_LENGTH
  ) {
    errors.fullName = `Họ tên phải dài từ ${FULL_NAME_MIN_LENGTH} đến ${FULL_NAME_MAX_LENGTH} ký tự`
  }
  if (!tel && hadPhone) {
    errors.phone = 'Không thể để trống số điện thoại'
  } else if (tel && !isValidVietnamPhone(tel)) {
    errors.phone = 'Số điện thoại không đúng định dạng Việt Nam'
  }
  return errors
}

/** Chỉ gửi trường thay đổi; payload rỗng nghĩa là không có gì để lưu. */
export function buildPayload(
  fullName: string,
  phone: string,
  initialFullName: string,
  initialPhone: string
): ProfilePayload {
  const payload: ProfilePayload = {}
  const name = fullName.trim()
  const tel = phone.trim()
  if (name !== initialFullName.trim()) payload.fullName = name
  if (tel && tel !== initialPhone.trim()) payload.phone = tel
  return payload
}

/** Backend trả lỗi theo trường tại `body.details.errors[{field,message}]`. */
export function readServerFieldErrors(err: unknown): FieldErrors {
  if (!(err instanceof ApiClientError) || err.status !== 400) return {}
  const details = err.body?.details as
    | { errors?: { field?: string; message?: string }[] }
    | undefined
  const result: FieldErrors = {}
  for (const item of details?.errors ?? []) {
    if (
      (item.field === 'fullName' || item.field === 'phone') &&
      item.message &&
      !result[item.field]
    ) {
      result[item.field] = item.message
    }
  }
  return result
}

export interface ProfileEditModalProps {
  visible: boolean
  email: string
  initialFullName: string
  initialPhone: string
  onClose: () => void
  onSaved: (updated: { fullName: string; phone?: string | undefined }) => void
}

export function ProfileEditModal({
  visible,
  email,
  initialFullName,
  initialPhone,
  onClose,
  onSaved,
}: ProfileEditModalProps): React.ReactElement {
  const [fullName, setFullName] = useState(initialFullName)
  const [phone, setPhone] = useState(initialPhone)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const clearError = (field: ProfileField): void =>
    setErrors(prev => ({ ...prev, [field]: undefined }))

  const handleSave = async (): Promise<void> => {
    setGeneralError(null)
    const found = validateProfile(fullName, phone, initialPhone.trim() !== '')
    if (found.fullName || found.phone) {
      setErrors(found)
      return
    }
    setErrors({})

    const payload = buildPayload(fullName, phone, initialFullName, initialPhone)
    if (!payload.fullName && !payload.phone) {
      onClose()
      return
    }

    setIsSaving(true)
    try {
      await apiClient.patch('/users/me', payload)
      const name = fullName.trim()
      const tel = phone.trim()
      onSaved(tel ? { fullName: name, phone: tel } : { fullName: name })
      onClose()
      Alert.alert('Thành công', 'Đã cập nhật hồ sơ cá nhân thành công!')
    } catch (err: unknown) {
      const serverErrors = readServerFieldErrors(err)
      if (serverErrors.fullName || serverErrors.phone) {
        setErrors(serverErrors)
      } else {
        setGeneralError(
          err instanceof Error
            ? err.message
            : 'Không thể cập nhật hồ sơ cá nhân'
        )
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardSafeView className="flex-1 bg-black/50 justify-center items-center p-4">
        <View className="bg-white rounded-2xl p-5 w-full max-w-sm gap-4 border border-border shadow-lg">
          <View className="flex-row justify-between items-center pb-2 border-b border-border/50">
            <Text className="font-display font-bold text-sm text-fg">
              Chỉnh sửa thông tin cá nhân
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng"
              onPress={onClose}
              className="min-h-11 min-w-11 items-center justify-center"
            >
              <Ionicons name="close" size={20} color={themeColors.muted} />
            </Pressable>
          </View>

          <View className="gap-3">
            <View className="gap-1">
              <Text className="text-[11px] text-muted font-medium">
                Email (Không thể thay đổi)
              </Text>
              <View className="bg-surface-muted/60 border border-border/60 rounded-xl px-3 py-2">
                <Text className="text-xs text-muted font-medium">{email}</Text>
              </View>
            </View>

            <View className="gap-1">
              <Text className="text-[11px] text-fg font-semibold">
                Họ và tên hiển thị
              </Text>
              <TextInput
                value={fullName}
                onChangeText={text => {
                  setFullName(text)
                  if (errors.fullName) clearError('fullName')
                }}
                placeholder="Nhập họ và tên"
                accessibilityLabel="Họ và tên hiển thị"
                className="border border-border rounded-xl px-3 py-2 text-xs text-fg bg-surface"
              />
              {errors.fullName ? (
                <Text className="text-[11px] text-danger">
                  {errors.fullName}
                </Text>
              ) : (
                <Text className="text-[11px] text-muted">
                  Họ tên trên hợp đồng lấy theo CCCD đã xác minh.
                </Text>
              )}
            </View>

            <View className="gap-1">
              <Text className="text-[11px] text-fg font-semibold">
                Số điện thoại
              </Text>
              <TextInput
                value={phone}
                onChangeText={text => {
                  setPhone(text)
                  if (errors.phone) clearError('phone')
                }}
                placeholder="Ví dụ: 0912345678"
                keyboardType="phone-pad"
                accessibilityLabel="Số điện thoại"
                className="border border-border rounded-xl px-3 py-2 text-xs text-fg bg-surface"
              />
              {errors.phone ? (
                <Text className="text-[11px] text-danger">{errors.phone}</Text>
              ) : null}
            </View>

            {generalError ? (
              <Text className="text-[11px] text-danger font-medium">
                {generalError}
              </Text>
            ) : null}
          </View>

          <View className="flex-row gap-2 pt-2 border-t border-border/50">
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              className="flex-1 min-h-11 rounded-xl border border-border items-center justify-center active:bg-surface-muted"
            >
              <Text className="text-xs font-semibold text-muted">Hủy</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={handleSave}
              disabled={isSaving}
              className="flex-1 min-h-11 rounded-xl bg-primary items-center justify-center flex-row gap-1.5 active:opacity-90"
            >
              {isSaving ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : null}
              <Text className="text-xs font-bold text-white">Lưu thay đổi</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardSafeView>
    </Modal>
  )
}
