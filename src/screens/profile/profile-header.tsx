import React from 'react'
import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export interface ProfileHeaderProps {
  role: 'tenant' | 'landlord'
  isKycVerified: boolean
  walletConnected: boolean
  walletAddress: string
  usdtBalance: number
  handleConnectWallet: () => void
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
  role,
  isKycVerified,
  walletConnected,
  walletAddress,
  usdtBalance,
  handleConnectWallet,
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
                <Text className="text-[8px] font-bold text-success">
                  KYC ĐÃ XÁC MINH
                </Text>
              </View>
            ) : (
              <View className="bg-warning-soft px-1.5 py-0.5 rounded border border-warning/15 flex-row items-center gap-0.5">
                <Ionicons name="alert-circle" size={10} color="#D08770" />
                <Text className="text-[8px] font-bold text-warning">
                  CHƯA XÁC MINH KYC
                </Text>
              </View>
            )}
          </View>
          <Text className="font-body text-xs text-muted">{userEmail}</Text>
          {!isKycVerified && (
            <Text className="text-[9px] text-danger font-medium mt-0.5">
              * Yêu cầu xác minh danh tính CCCD ngay ở phần Tiến trình.
            </Text>
          )}
          <View className="flex-row items-center gap-1 mt-0.5">
            <Ionicons name="trending-up" size={12} color="#C65A3A" />
            <Text className="font-semibold text-[10px] text-primary uppercase tracking-wider font-bold">
              Credit: {role === 'tenant' ? '780 (Vàng)' : '820 (Kim Cương)'}
            </Text>
          </View>
        </View>
      </View>

      {/* Bank Link status (demo, người thuê). Chủ nhà dùng thẻ Ví nhận tiền thật. */}
      {role === 'tenant' ? (
        <View className="flex-row items-center justify-between border-t border-border/60 pt-3">
          <Text className="font-body text-xs text-muted">
            Liên kết ngân hàng:
          </Text>
          {walletConnected ? (
            <View className="items-end max-w-[160px]">
              <Text className="font-semibold text-xs text-fg truncate">
                {walletAddress}
              </Text>
              <Text className="text-[9px] text-muted mt-0.5">
                Số dư: {usdtBalance.toLocaleString()} VND
              </Text>
            </View>
          ) : (
            <Text className="font-body text-xs text-muted">Chưa liên kết</Text>
          )}
          <Pressable
            onPress={handleConnectWallet}
            className="bg-primary-soft border border-primary/20 px-3 py-1.5 rounded-lg active:opacity-80"
          >
            <Text className="font-display font-bold text-[10px] text-primary">
              {walletConnected ? 'Hủy liên kết' : 'Liên kết PayOS'}
            </Text>
          </Pressable>
        </View>
      ) : null}
      {isKycVerified && (
        <View className="flex-row items-center justify-between border-t border-border/30 pt-2 mt-1">
          <Text className="font-body text-[9px] text-success font-medium">
            Danh tính Fabric CA:
          </Text>
          <Text className="font-mono text-[9px] text-success font-bold">
            {role === 'tenant'
              ? 'org1.tenant.nguyen_van_a'
              : 'org1.landlord.le_hoang_minh'}{' '}
            (X.509)
          </Text>
        </View>
      )}
    </View>
  )
}
