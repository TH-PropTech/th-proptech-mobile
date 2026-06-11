import { useState } from 'react'
import { Alert, FlatList, Pressable, ScrollView, Text, View } from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { Button } from '@/shared/ui/button'
import { useApp } from '@/hooks/use-app'
import { Badge } from '@/shared/ui/badge'

export function ProfileScreen(): React.ReactElement {
  const { user, signOut, notifications, markAllNotificationsRead } = useApp()
  const [showNotiFeed, setShowNotiFeed] = useState(true)

  const handleSignOut = (): void => {
    Alert.alert('Đăng xuất', 'Bạn có chắc chắn muốn đăng xuất khỏi tài khoản?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Đồng ý',
        style: 'destructive',
        onPress: () => {
          signOut()
          router.replace('/(auth)/login')
        },
      },
    ])
  }

  return (
    <Screen scroll={false} padded={false}>
      <View className="px-5">
        <AppHeader title="Cá nhân" />
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
        className="flex-1 bg-transparent"
      >
        {/* Profile Details Header Card */}
        <View className="bg-surface border-b border-border p-5 gap-4">
          <View className="flex-row items-center gap-4">
            <View className="h-16 w-16 items-center justify-center rounded-full bg-primary-soft">
              <Text className="font-display font-bold text-xl text-primary">
                {user.fullName.split(' ').pop()?.substring(0, 2).toUpperCase()}
              </Text>
            </View>
            <View className="flex-1 gap-1">
              <Text className="font-display font-bold text-lg text-fg">{user.fullName}</Text>
              <Text className="font-body text-xs text-muted">{user.email}</Text>
              <Text className="font-body text-xs text-muted">{user.phone}</Text>
            </View>
          </View>

          {/* KYC Status Details */}
          <View className="bg-success/5 border border-success/20 rounded-xl p-4 gap-2.5">
            <View className="flex-row items-center justify-between">
              <Text className="font-display font-bold text-xs text-success uppercase tracking-wider">
                ĐỊNH DANH CÁ NHÂN (KYC)
              </Text>
              <Badge variant="success">Đã xác minh</Badge>
            </View>
            <View className="gap-1 border-t border-success/15 pt-2.5">
              <Text className="font-body text-xs text-muted">
                Số CCCD: <Text className="font-semibold text-fg">{user.citizenId}</Text>
              </Text>
              <Text className="font-body text-xs text-muted">
                Trạng thái: <Text className="font-semibold text-fg">Hồ sơ đã được mã hóa bảo mật trên Ledger.</Text>
              </Text>
            </View>
          </View>
        </View>

        {/* Menu Options */}
        <View className="px-5 py-6 gap-4">
          {/* Notifications feed toggle */}
          <View className="bg-surface border border-border rounded-2xl overflow-hidden">
            <Pressable
              onPress={() => setShowNotiFeed((prev) => !prev)}
              className="flex-row items-center justify-between p-4 border-b border-border/60 active:bg-surface-muted"
            >
              <View className="flex-row items-center gap-3">
                <Ionicons name="notifications" size={20} color="#C65A3A" />
                <Text className="font-semibold text-sm text-fg">Thông báo của bạn</Text>
              </View>
              <View className="flex-row items-center gap-2">
                {notifications.some((n) => !n.read) && (
                  <Badge variant="primary">Mới</Badge>
                )}
                <Ionicons
                  name={showNotiFeed ? 'chevron-down' : 'chevron-forward'}
                  size={16}
                  color="#A49389"
                />
              </View>
            </Pressable>

            {showNotiFeed && (
              <View className="p-4 gap-3 bg-surface-muted/30">
                {notifications.length > 0 ? (
                  <>
                    <View className="flex-row items-center justify-between border-b border-border pb-2.5 mb-1">
                      <Text className="font-body text-xs text-muted">Hộp thư thông báo</Text>
                      <Pressable onPress={markAllNotificationsRead}>
                        <Text className="font-semibold text-xs text-primary">Đánh dấu đã đọc tất cả</Text>
                      </Pressable>
                    </View>
                    {notifications.map((noti) => (
                      <View
                        key={noti.id}
                        className={`p-3 rounded-xl border ${
                          noti.read
                            ? 'bg-surface border-border/40'
                            : 'bg-white border-primary/20 shadow-sm'
                        }`}
                      >
                        <View className="flex-row items-center justify-between">
                          <Text className={`font-semibold text-xs ${noti.read ? 'text-fg' : 'text-primary'}`}>
                            {noti.title}
                          </Text>
                          <Text className="font-body text-[9px] text-muted">{noti.createdAt}</Text>
                        </View>
                        <Text className="mt-1 font-body text-xs text-muted leading-4">
                          {noti.message}
                        </Text>
                      </View>
                    ))}
                  </>
                ) : (
                  <Text className="font-body text-xs text-muted text-center py-4">
                    Không có thông báo nào.
                  </Text>
                )}
              </View>
            )}
          </View>

          {/* Account Security Option */}
          <View className="bg-surface border border-border rounded-2xl overflow-hidden">
            <Pressable
              onPress={() => router.push('/properties/favorites')}
              className="flex-row items-center justify-between p-4 border-b border-border/60 active:bg-surface-muted"
            >
              <View className="flex-row items-center gap-3">
                <Ionicons name="heart" size={20} color="#D64545" />
                <Text className="font-semibold text-sm text-fg">Căn hộ đã lưu</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#A49389" />
            </Pressable>

            <Pressable
              onPress={() => Alert.alert('Tính năng', 'Tính năng đang được phát triển.')}
              className="flex-row items-center justify-between p-4 border-b border-border/60 active:bg-surface-muted"
            >
              <View className="flex-row items-center gap-3">
                <Ionicons name="lock-closed" size={20} color="#C65A3A" />
                <Text className="font-semibold text-sm text-fg">Bảo mật & Thiết bị</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#A49389" />
            </Pressable>

            <Pressable
              onPress={() => Alert.alert('Tính năng', 'Tính năng đang được phát triển.')}
              className="flex-row items-center justify-between p-4 border-b border-border/60 active:bg-surface-muted"
            >
              <View className="flex-row items-center gap-3">
                <Ionicons name="settings-sharp" size={20} color="#C65A3A" />
                <Text className="font-semibold text-sm text-fg">Cài đặt ứng dụng</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#A49389" />
            </Pressable>

            <Pressable
              onPress={() => Alert.alert('Tính năng', 'Tính năng đang được phát triển.')}
              className="flex-row items-center justify-between p-4 active:bg-surface-muted"
            >
              <View className="flex-row items-center gap-3">
                <Ionicons name="help-circle" size={20} color="#C65A3A" />
                <Text className="font-semibold text-sm text-fg">Trung tâm hỗ trợ</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#A49389" />
            </Pressable>
          </View>

          {/* Logout Button */}
          <Button variant="danger" className="mt-4" onPress={handleSignOut}>
            Đăng xuất tài khoản
          </Button>
        </View>
      </ScrollView>
    </Screen>
  )
}
