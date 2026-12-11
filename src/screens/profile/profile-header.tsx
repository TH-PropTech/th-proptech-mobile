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
  return name
    .split(' ')
    .filter(Boolean)
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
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
    <View className="bg-surface border-b border-border p-5 gap-4">
      <View className="flex-row items-center gap-4">
        <View className="h-16 w-16 items-center justify-center rounded-full bg-primary-soft border border-primary/10">
          <Text className="font-display font-bold text-xl text-primary">
            {getInitials(currentName)}
          </Text>
        </View>
        <View className="flex-1 gap-1">
          <View className="flex-row items-center gap-2 flex-wrap">
            <Text className="font-display font-bold text-base text-fg">
              {currentName}
            </Text>
            {isKycVerified ? (
              <View className="bg-success-soft px-1.5 py-0.5 rounded border border-success/15 flex-row items-center gap-0.5">
                <Ionicons name="shield-checkmark" size={10} color="#6B8E4E" />
                <Text className="text-[11px] font-bold text-success">
                  ĐÃ XÁC MINH DANH TÍNH
                </Text>
              </View>
            ) : (
              <View className="bg-warning-soft px-1.5 py-0.5 rounded border border-warning/15 flex-row items-center gap-0.5">
                <Ionicons name="alert-circle" size={10} color="#D08770" />
                <Text className="text-[11px] font-bold text-warning">
                  CHƯA XÁC MINH DANH TÍNH
                </Text>
              </View>
            )}
          </View>

          <Text className="font-body text-xs text-muted">{userEmail}</Text>
          {currentPhone ? (
            <Text className="font-body text-[11px] text-muted">
              SĐT: {currentPhone}
            </Text>
          ) : null}

          {!isKycVerified && (
            <Text className="text-[11px] text-danger font-medium mt-0.5">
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
        <Text className="text-xs font-bold text-primary">Sửa hồ sơ</Text>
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
