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
import { apiClient } from '@/shared/api/api-client'
import { themeColors } from '@/shared/config/theme'

export interface ProfileHeaderProps {
  isKycVerified: boolean
  userName: string
  userEmail: string
  userPhone?: string
  onProfileUpdated?: (updated: {
    fullName: string
    phone?: string | undefined
  }) => void
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

// Kiểm tra định dạng số điện thoại Việt Nam chuẩn (10 số, đầu 03, 05, 07, 08, 09 hoặc +84)
export function isValidVietnamPhone(phone: string): boolean {
  if (!phone.trim()) return true // Không bắt buộc nếu để trống
  const cleaned = phone.trim().replace(/\s+/g, '')
  return /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/.test(cleaned)
}

export function ProfileHeader({
  isKycVerified,
  userName,
  userEmail,
  userPhone,
  onProfileUpdated,
}: ProfileHeaderProps): React.ReactElement {
  const [currentName, setCurrentName] = useState(userName)
  const [currentPhone, setCurrentPhone] = useState(userPhone || '')

  // Edit Modal State
  const [isEditing, setIsEditing] = useState(false)
  const [editName, setEditName] = useState(userName)
  const [editPhone, setEditPhone] = useState(userPhone || '')
  const [phoneError, setPhoneError] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const handleOpenEdit = (): void => {
    setEditName(currentName)
    setEditPhone(currentPhone)
    setPhoneError(null)
    setNameError(null)
    setIsEditing(true)
  }

  const handleSave = async (): Promise<void> => {
    const trimmedName = editName.trim()
    const trimmedPhone = editPhone.trim()

    if (!trimmedName) {
      setNameError('Vui lòng nhập họ và tên')
      return
    }
    setNameError(null)

    if (trimmedPhone && !isValidVietnamPhone(trimmedPhone)) {
      setPhoneError('Số điện thoại không đúng định dạng Việt Nam')
      return
    }
    setPhoneError(null)

    setIsSaving(true)
    try {
      const payload: { fullName: string; phone?: string } = {
        fullName: trimmedName,
      }
      if (trimmedPhone) {
        payload.phone = trimmedPhone
      }

      await apiClient.patch('/users/me', payload)

      setCurrentName(trimmedName)
      setCurrentPhone(trimmedPhone)
      onProfileUpdated?.(
        trimmedPhone
          ? { fullName: trimmedName, phone: trimmedPhone }
          : { fullName: trimmedName }
      )
      setIsEditing(false)
      Alert.alert('Thành công', 'Đã cập nhật hồ sơ cá nhân thành công!')
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Không thể cập nhật hồ sơ cá nhân'
      Alert.alert('Lỗi cập nhật', msg)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <View className="bg-surface border-b border-border p-5 gap-4">
      <View className="flex-row items-center gap-4">
        <View className="h-16 w-16 items-center justify-center rounded-full bg-primary-soft border border-primary/10">
          <Text className="font-display font-bold text-xl text-primary">
            {getInitials(currentName)}
          </Text>
        </View>
        <View className="flex-1 gap-1">
          <View className="flex-row flex-wrap items-center justify-between gap-1.5">
            <View className="flex-row items-center gap-2 flex-1 flex-wrap">
              <Text className="font-display font-bold text-base text-fg">
                {currentName}
              </Text>
              {isKycVerified ? (
                <View className="bg-success-soft px-1.5 py-0.5 rounded border border-success/15 flex-row items-center gap-0.5">
                  <Ionicons name="shield-checkmark" size={10} color="#6B8E4E" />
                  <Text className="text-[11px] font-bold text-success">
                    KYC ĐÃ XÁC MINH
                  </Text>
                </View>
              ) : (
                <View className="bg-warning-soft px-1.5 py-0.5 rounded border border-warning/15 flex-row items-center gap-0.5">
                  <Ionicons name="alert-circle" size={10} color="#D08770" />
                  <Text className="text-[11px] font-bold text-warning">
                    CHƯA XÁC MINH KYC
                  </Text>
                </View>
              )}
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Chỉnh sửa thông tin hồ sơ"
              onPress={handleOpenEdit}
              className="p-1.5 rounded-lg border border-border bg-surface-muted active:opacity-70"
            >
              <Ionicons
                name="create-outline"
                size={16}
                color={themeColors.primary}
              />
            </Pressable>
          </View>

          <Text className="font-body text-xs text-muted">{userEmail}</Text>
          {currentPhone ? (
            <Text className="font-body text-[11px] text-muted">
              SĐT: {currentPhone}
            </Text>
          ) : null}

          {!isKycVerified && (
            <Text className="text-[11px] text-danger font-medium mt-0.5">
              * Yêu cầu xác minh danh tính CCCD ngay ở phần Tiến trình.
            </Text>
          )}
        </View>
      </View>

      {/* Edit Profile Modal */}
      <Modal
        visible={isEditing}
        transparent
        animationType="fade"
        onRequestClose={() => setIsEditing(false)}
      >
        <View className="flex-1 bg-black/50 justify-center items-center p-4">
          <View className="bg-white rounded-2xl p-5 w-full max-w-sm gap-4 border border-border shadow-lg">
            <View className="flex-row justify-between items-center pb-2 border-b border-border/50">
              <Text className="font-display font-bold text-sm text-fg">
                Chỉnh sửa thông tin cá nhân
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Đóng"
                onPress={() => setIsEditing(false)}
              >
                <Ionicons name="close" size={20} color={themeColors.muted} />
              </Pressable>
            </View>

            <View className="gap-3">
              {/* Readonly Email */}
              <View className="gap-1">
                <Text className="text-[10px] text-muted font-medium">
                  Email (Không thể thay đổi)
                </Text>
                <View className="bg-surface-muted/60 border border-border/60 rounded-xl px-3 py-2">
                  <Text className="text-xs text-muted font-medium">
                    {userEmail}
                  </Text>
                </View>
              </View>

              {/* Full Name */}
              <View className="gap-1">
                <Text className="text-[10px] text-fg font-semibold">
                  Họ và tên hiển thị
                </Text>
                <TextInput
                  value={editName}
                  onChangeText={text => {
                    setEditName(text)
                    if (nameError) setNameError(null)
                  }}
                  placeholder="Nhập họ và tên"
                  className="border border-border rounded-xl px-3 py-2 text-xs text-fg bg-surface"
                />
                {nameError ? (
                  <Text className="text-[10px] text-danger">{nameError}</Text>
                ) : null}
              </View>

              {/* Phone Number */}
              <View className="gap-1">
                <Text className="text-[10px] text-fg font-semibold">
                  Số điện thoại
                </Text>
                <TextInput
                  value={editPhone}
                  onChangeText={text => {
                    setEditPhone(text)
                    if (phoneError) setPhoneError(null)
                  }}
                  placeholder="Ví dụ: 0912345678"
                  keyboardType="phone-pad"
                  className="border border-border rounded-xl px-3 py-2 text-xs text-fg bg-surface"
                />
                {phoneError ? (
                  <Text className="text-[10px] text-danger">{phoneError}</Text>
                ) : null}
              </View>
            </View>

            <View className="flex-row gap-2 pt-2 border-t border-border/50">
              <Pressable
                onPress={() => setIsEditing(false)}
                className="flex-1 py-2.5 rounded-xl border border-border items-center active:bg-surface-muted"
              >
                <Text className="text-xs font-semibold text-muted">Hủy</Text>
              </Pressable>
              <Pressable
                onPress={handleSave}
                disabled={isSaving}
                className="flex-1 py-2.5 rounded-xl bg-primary items-center justify-center flex-row gap-1.5 active:opacity-90"
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : null}
                <Text className="text-xs font-bold text-white">
                  Lưu thay đổi
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}
