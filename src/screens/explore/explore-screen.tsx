import { useEffect, useState } from 'react'
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { ChoiceChip } from '@/shared/ui/choice-chip'
import { PropertyCard } from '@/features/properties/property-card'
import { EmptyState } from '@/shared/ui/empty-state'
import { filterProperties } from '@/domain/property-filter'
import { mobileRepository } from '@/data/repository'
import type { PropertyDetail, PropertyFilters } from '@/domain/types'
import { formatMonthlyRent } from '@/shared/lib/format'
import Svg, { Path, Rect } from 'react-native-svg'

export function ExploreScreen(): React.ReactElement {
  const [allProperties, setAllProperties] = useState<PropertyDetail[]>([])
  const [filtered, setFiltered] = useState<PropertyDetail[]>([])
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list')
  const [selectedMapProp, setSelectedMapProp] = useState<PropertyDetail | null>(null)

  // Filter states
  const [query, setQuery] = useState('')
  const [selectedCity, setSelectedCity] = useState<string | undefined>(undefined)
  const [maxPrice, setMaxPrice] = useState<number | undefined>(undefined)
  const [selectedBeds, setSelectedBeds] = useState<number | undefined>(undefined)
  const [onlyAvailable, setOnlyAvailable] = useState(true)
  const [showFilters, setShowFilters] = useState(false)

  // Load initial data
  useEffect(() => {
    void mobileRepository.listProperties().then((data) => {
      setAllProperties(data)
    })
  }, [])

  // Apply filtering
  useEffect(() => {
    const filters: PropertyFilters = {
      query: query || undefined,
      city: selectedCity,
      maxPrice,
      bedrooms: selectedBeds,
      onlyAvailable,
    }
    const result = filterProperties(allProperties, filters) as PropertyDetail[]
    setFiltered(result)
  }, [allProperties, query, selectedCity, maxPrice, selectedBeds, onlyAvailable])

  const resetFilters = (): void => {
    setQuery('')
    setSelectedCity(undefined)
    setMaxPrice(undefined)
    setSelectedBeds(undefined)
    setOnlyAvailable(true)
  }

  return (
    <Screen scroll={false} padded={false}>
      <View className="px-5 flex-row justify-between items-center bg-bg pt-1">
        <View className="flex-1">
          <AppHeader title="Khám phá" />
        </View>
        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={() => setViewMode(prev => prev === 'list' ? 'map' : 'list')}
            className="h-10 w-10 items-center justify-center rounded-full border border-border bg-surface active:bg-surface-muted shadow-sm"
          >
            <Ionicons name={viewMode === 'list' ? 'map-outline' : 'list-outline'} size={20} color="#C65A3A" />
          </Pressable>
          <Pressable
            onPress={() => router.push('/properties/favorites')}
            className="h-10 w-10 items-center justify-center rounded-full border border-border bg-surface active:bg-surface-muted shadow-sm"
          >
            <Ionicons name="heart" size={20} color="#D64545" />
          </Pressable>
        </View>
      </View>

      {/* Search Bar & Toggle Filter Button */}
      <View className="bg-surface border-b border-border px-5 py-4 gap-3">
        <View className="flex-row gap-3">
          <View className="flex-1 flex-row items-center gap-3 bg-surface-muted border border-border rounded-xl px-4 py-2.5">
            <Ionicons name="search-outline" size={18} color="#A49389" />
            <TextInput
              className="flex-1 font-body text-sm text-fg"
              placeholder="Nhập khu vực, tên dự án..."
              value={query}
              onChangeText={setQuery}
              placeholderTextColor="#A49389"
            />
            {query ? (
              <Pressable onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={16} color="#A49389" />
              </Pressable>
            ) : null}
          </View>

          <Pressable
            onPress={() => setShowFilters((prev) => !prev)}
            className={`h-11 w-11 items-center justify-center rounded-xl border ${
              showFilters
                ? 'bg-primary border-primary'
                : 'bg-surface border-border active:bg-surface-muted'
            }`}
          >
            <Ionicons
              name="funnel-outline"
              size={18}
              color={showFilters ? '#FFFFFF' : '#C65A3A'}
            />
          </Pressable>
        </View>

        {/* Quick horizontal filter tag bar */}
        {!showFilters ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
          >
            <ChoiceChip
              label="Còn trống"
              selected={onlyAvailable}
              onPress={() => setOnlyAvailable((prev) => !prev)}
            />
            <ChoiceChip
              label="TP.HCM"
              selected={selectedCity === 'TP.HCM'}
              onPress={() =>
                setSelectedCity((city) => (city === 'TP.HCM' ? undefined : 'TP.HCM'))
              }
            />
            <ChoiceChip
              label="Hà Nội"
              selected={selectedCity === 'Hà Nội'}
              onPress={() =>
                setSelectedCity((city) => (city === 'Hà Nội' ? undefined : 'Hà Nội'))
              }
            />
            <ChoiceChip
              label="Dưới 15tr"
              selected={maxPrice === 15}
              onPress={() => setMaxPrice((price) => (price === 15 ? undefined : 15))}
            />
            <ChoiceChip
              label="2 PN"
              selected={selectedBeds === 2}
              onPress={() => setSelectedBeds((beds) => (beds === 2 ? undefined : 2))}
            />
          </ScrollView>
        ) : null}

        {/* Detailed Expandable Filter Panel */}
        {showFilters ? (
          <View className="pt-2 gap-4 border-t border-border mt-2">
            <View className="flex-row items-center justify-between">
              <Text className="font-semibold text-xs text-fg uppercase tracking-wider">
                Bộ lọc nâng cao
              </Text>
              <Pressable onPress={resetFilters}>
                <Text className="font-semibold text-xs text-primary">Xóa bộ lọc</Text>
              </Pressable>
            </View>

            {/* City */}
            <View className="gap-2">
              <Text className="font-semibold text-xs text-muted">Thành phố</Text>
              <View className="flex-row gap-2">
                {['TP.HCM', 'Hà Nội'].map((city) => (
                  <ChoiceChip
                    key={city}
                    label={city}
                    selected={selectedCity === city}
                    onPress={() =>
                      setSelectedCity((prev) => (prev === city ? undefined : city))
                    }
                  />
                ))}
              </View>
            </View>

            {/* Price */}
            <View className="gap-2">
              <Text className="font-semibold text-xs text-muted">Giá thuê tối đa (Triệu/tháng)</Text>
              <View className="flex-row gap-2">
                {[15, 25, 40].map((price) => (
                  <ChoiceChip
                    key={price}
                    label={`Dưới ${price}tr`}
                    selected={maxPrice === price}
                    onPress={() =>
                      setMaxPrice((prev) => (prev === price ? undefined : price))
                    }
                  />
                ))}
              </View>
            </View>

            {/* Bedrooms */}
            <View className="gap-2">
              <Text className="font-semibold text-xs text-muted">Số phòng ngủ</Text>
              <View className="flex-row gap-2">
                {[1, 2, 3].map((beds) => (
                  <ChoiceChip
                    key={beds}
                    label={`${beds} PN`}
                    selected={selectedBeds === beds}
                    onPress={() =>
                      setSelectedBeds((prev) => (prev === beds ? undefined : beds))
                    }
                  />
                ))}
              </View>
            </View>

            {/* Availability */}
            <View className="flex-row items-center justify-between border-t border-border pt-3">
              <Text className="font-semibold text-xs text-muted">Chỉ hiển thị căn hộ còn trống</Text>
              <Pressable
                onPress={() => setOnlyAvailable((prev) => !prev)}
                className={`h-7 w-12 rounded-full p-0.5 justify-center ${
                  onlyAvailable ? 'bg-success items-end' : 'bg-[#E3D8D0] items-start'
                }`}
              >
                <View className="h-6 w-6 rounded-full bg-white shadow-sm" />
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>

      {/* Map View or List View */}
      {viewMode === 'map' ? (
        <View className="flex-1 bg-[#E5E9F0] relative">
          {/* Simulated Map Background using SVG */}
          <View className="absolute inset-0">
            <Svg height="100%" width="100%">
              {/* Roads / Rivers */}
              <Path d="M -50 200 Q 150 220 250 150 T 600 180" fill="none" stroke="#81A1C1" strokeWidth="24" opacity="0.6" />
              <Path d="M 120 -50 L 150 800" fill="none" stroke="#D8DEE9" strokeWidth="16" opacity="0.8" />
              <Path d="M 280 -50 L 250 800" fill="none" stroke="#D8DEE9" strokeWidth="12" opacity="0.8" />
            </Svg>
          </View>

          {/* Interactive Map Pins */}
          {filtered.map((item, idx) => {
            const x = 50 + (idx * 110) % 280
            const y = 80 + (idx * 95) % 400
            return (
              <Pressable
                key={item.id}
                onPress={() => setSelectedMapProp(item)}
                style={{ left: x, top: y }}
                className="absolute flex-col items-center z-10 active:scale-110"
              >
                <View className="bg-primary px-2 py-1 rounded-full shadow-lg">
                  <Text className="text-[9px] font-bold text-white">
                    {formatMonthlyRent(item.priceMonthly)}
                  </Text>
                </View>
                <View className="h-2 w-2 rounded-full bg-primary border border-white mt-0.5" />
              </Pressable>
            )
          })}

          {/* Selected Property Popup Card */}
          {selectedMapProp && (
            <View className="absolute bottom-5 left-5 right-5 bg-surface border border-border rounded-2xl p-4 shadow-xl space-y-3 z-20">
              <View className="flex-row justify-between items-start">
                <View className="flex-1">
                  <Text className="text-[9px] font-bold text-primary uppercase">
                    {selectedMapProp.projectName || selectedMapProp.location}
                  </Text>
                  <Text numberOfLines={1} className="font-display text-sm font-bold text-fg">
                    {selectedMapProp.title}
                  </Text>
                  <Text className="text-xs text-primary font-bold mt-0.5">
                    {formatMonthlyRent(selectedMapProp.priceMonthly)}
                  </Text>
                </View>
                <Pressable
                  onPress={() => setSelectedMapProp(null)}
                  className="p-1 active:opacity-75"
                >
                  <Ionicons name="close" size={18} color="#2B211E" />
                </Pressable>
              </View>

              <Pressable
                onPress={() => {
                  setSelectedMapProp(null)
                  router.push(`/properties/${selectedMapProp.id}` as any)
                }}
                className="w-full bg-primary rounded-xl py-2 items-center active:bg-primary-hover"
              >
                <Text className="font-display font-bold text-[10px] text-white">Xem chi tiết</Text>
              </Pressable>
            </View>
          )}
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20, gap: 20, paddingBottom: 40 }}
          className="flex-1 bg-transparent"
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <PropertyCard
              property={item}
              onPress={() => router.push(`/properties/${item.id}` as any)}
            />
          )}
          ListEmptyComponent={
            <View className="py-10">
              <EmptyState
                title="Không tìm thấy căn hộ"
                message="Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm để tìm căn hộ phù hợp khác."
                actionLabel="Xóa bộ lọc"
                onAction={resetFilters}
              />
            </View>
          }
        />
      )}
    </Screen>
  )
}
