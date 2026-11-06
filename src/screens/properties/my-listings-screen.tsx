import React, { useEffect, useState } from 'react'
import {
  FlatList,
  Text,
  View,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { Button } from '@/shared/ui/button'
import { useApp } from '@/hooks/use-app'
import { mobileRepository } from '@/data/repository'
import { PostingStatusCard } from '@/features/apartment-posting/posting-status-card'
import type { LandlordListing } from '@/domain/landlord-listing'
import { router, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

const STATUS_FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'pending', label: 'Chờ duyệt' },
  { id: 'available', label: 'Hoạt động' },
  { id: 'rejected', label: 'Từ chối' },
  { id: 'expired', label: 'Hết hạn' },
] as const

type FilterType = (typeof STATUS_FILTERS)[number]['id']

export function MyListingsScreen(): React.ReactElement {
  const insets = useSafeAreaInsets()
  const { showToast } = useApp()
  const [listings, setListings] = useState<LandlordListing[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [filter, setFilter] = useState<FilterType>('all')
  const [renewingId, setRenewingId] = useState<string | undefined>(undefined)

  const fetchListings = async (): Promise<void> => {
    try {
      const data = await mobileRepository.getMyListings()
      setListings(data)
    } catch {
      showToast('Không thể tải danh sách bài đăng', 'error')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchListings()
  }, [])

  const handleRefresh = (): void => {
    setRefreshing(true)
    fetchListings()
  }

  const handleRenew = async (id: string): Promise<void> => {
    setRenewingId(id)
    try {
      await mobileRepository.renewApartment(id)
      showToast('Gia hạn bài đăng thành công thêm 30 ngày', 'success')
      await fetchListings()
    } catch {
      showToast('Gia hạn thất bại. Vui lòng thử lại.', 'error')
    } finally {
      setRenewingId(undefined)
    }
  }

  const handleEdit = (item: LandlordListing): void => {
    // Navigate to create form in edit mode
    router.push({
      pathname: '/properties/new' as unknown as Href,
      params: { editData: JSON.stringify(item) },
    } as unknown as Href)
  }

  const handlePressDetails = (id: string): void => {
    router.push(`/properties/${id}` as unknown as Href)
  }

  const filteredListings = listings.filter(item => {
    if (filter === 'all') return true
    return item.status === filter
  })

  return (
    <Screen scroll={false} padded={false}>
      <AppHeader
        title="Quản lý bài đăng"
        showBack
        onBack={() => router.back()}
      />

      {/* Filter Tabs */}
      <View className="bg-surface border-b border-border">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 10 }}
          className="flex-row"
        >
          {STATUS_FILTERS.map(f => (
            <Pressable
              key={f.id}
              onPress={() => setFilter(f.id)}
              className={`px-4 py-2 mr-2 rounded-full border ${
                filter === f.id
                  ? 'border-primary bg-primary-soft'
                  : 'border-border bg-white'
              }`}
            >
              <Text
                className={`font-semibold text-xs ${
                  filter === f.id ? 'text-primary font-bold' : 'text-fg'
                }`}
              >
                {f.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Main Content List */}
      <View className="flex-1 bg-surface-muted">
        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#C65A3A" />
          </View>
        ) : filteredListings.length === 0 ? (
          <View className="flex-1 items-center justify-center p-6 gap-3">
            <View className="w-12 h-12 rounded-full bg-surface items-center justify-center border border-border">
              <Ionicons
                name="document-text-outline"
                size={24}
                color="#A49389"
              />
            </View>
            <Text className="font-display font-bold text-sm text-fg">
              Không có bài đăng nào
            </Text>
            <Text className="font-body text-xs text-muted text-center max-w-[240px]">
              {filter === 'all'
                ? 'Bạn chưa tạo bài đăng căn hộ cho thuê nào.'
                : `Không tìm thấy bài đăng nào có trạng thái này.`}
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredListings}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <PostingStatusCard
                item={item}
                onRenew={handleRenew}
                onEdit={handleEdit}
                onPressDetails={handlePressDetails}
                renewingId={renewingId}
              />
            )}
            contentContainerStyle={{ padding: 16, paddingBottom: 80 }}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor="#C65A3A"
              />
            }
          />
        )}
      </View>

      {/* Floating Action Button to Add New Listing */}
      <View
        style={{ bottom: Math.max(insets.bottom, 20) }}
        className="absolute right-5 left-5"
      >
        <Button
          onPress={() => router.push('/properties/new' as unknown as Href)}
          className="shadow-lg"
          size="lg"
          icon={<Ionicons name="add" size={20} color="white" />}
        >
          Đăng tin mới
        </Button>
      </View>
    </Screen>
  )
}
