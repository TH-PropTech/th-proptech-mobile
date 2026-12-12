import React, { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { themeColors } from '@/shared/config/theme'
import { ProfileEditModal } from './profile-edit-modal'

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
  const words = name.split(' ').filter(Boolean)
  const first = words[0]
  if (!first) return ''
  const last = words[words.length - 1]
  if (words.length === 1 || !last) return first.slice(0, 2).toUpperCase()
  return `${first[0] ?? ''}${last[0] ?? ''}`.toUpperCase()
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
  const [isEditing, setIsEditing] = useState(false)

  return (
    <View className="bg-surface border-b border-border p-4 gap-3">
      <View className="flex-row items-center gap-3.5">
        <View className="h-14 w-14 items-center justify-center rounded-full bg-primary-soft border border-primary/15">
          <Text className="font-display font-bold text-lg text-primary">
            {getInitials(currentName)}
          </Text>
        </View>
        <View className="flex-1 gap-1">
          <Text
            className="font-display font-bold text-base text-fg"
            numberOfLines={1}
          >
            {currentName}
          </Text>
          <View className="flex-row items-center">
            {isKycVerified ? (
              <View className="bg-success-soft px-2 py-0.5 rounded-md border border-success/20 flex-row items-center gap-1">
                <Ionicons name="shield-checkmark" size={11} color="#6B8E4E" />
                <Text className="text-[11px] font-bold text-success">
                  Đã xác minh CCCD
                </Text>
              </View>
            ) : (
              <View className="bg-warning-soft px-2 py-0.5 rounded-md border border-warning/20 flex-row items-center gap-1">
                <Ionicons name="alert-circle" size={11} color="#D08770" />
                <Text className="text-[11px] font-bold text-warning">
                  Chưa xác minh CCCD
                </Text>
              </View>
            )}
          </View>

          <Text className="font-body text-xs text-muted" numberOfLines={1}>
            {userEmail}
          </Text>
          {currentPhone ? (
            <Text className="font-body text-xs text-muted">
              SĐT: {currentPhone}
            </Text>
          ) : null}

          {!isKycVerified && (
            <Text className="text-xs text-danger font-medium mt-0.5">
              * Vui lòng xác minh danh tính CCCD để kích hoạt chữ ký số.
            </Text>
          )}
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sửa hồ sơ cá nhân"
        onPress={() => setIsEditing(true)}
        className="min-h-11 flex-row items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-muted active:opacity-70"
      >
        <Ionicons name="create-outline" size={16} color={themeColors.primary} />
        <Text className="font-display text-xs text-primary px-0.5">
          Sửa hồ sơ
        </Text>
      </Pressable>

      {/* Mount khi mở để form luôn khởi tạo lại từ dữ liệu hiện tại */}
      {isEditing ? (
        <ProfileEditModal
          visible
          email={userEmail}
          initialFullName={currentName}
          initialPhone={currentPhone}
          onClose={() => setIsEditing(false)}
          onSaved={updated => {
            setCurrentName(updated.fullName)
            setCurrentPhone(updated.phone ?? '')
            onProfileUpdated?.(updated)
          }}
        />
      ) : null}
    </View>
  )
}
