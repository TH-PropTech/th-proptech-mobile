import React from 'react'
import { Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export interface ProfileHeaderProps {
  isKycVerified: boolean
  userName: string
  userEmail: string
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
}: ProfileHeaderProps): React.ReactElement {
  return (
    <View className="bg-surface border-b border-border p-5 gap-4">
      <View className="flex-row items-center gap-4">
        <View className="h-16 w-16 items-center justify-center rounded-full bg-primary-soft border border-primary/10">
          <Text className="font-display font-bold text-xl text-primary">
            {getInitials(userName)}
          </Text>
        </View>
        <View className="flex-1 gap-1">
          <View className="flex-row flex-wrap items-center gap-1.5">
            <Text className="font-display font-bold text-base text-fg">
              {userName}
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
          <Text className="font-body text-xs text-muted">{userEmail}</Text>
          {!isKycVerified && (
            <Text className="text-[11px] text-danger font-medium mt-0.5">
              * Yêu cầu xác minh danh tính CCCD ngay ở phần Tiến trình.
            </Text>
          )}
        </View>
      </View>
    </View>
  )
}
