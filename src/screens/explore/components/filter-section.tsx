import { Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { ChoiceChip } from '@/shared/ui/choice-chip'

interface FilterSectionProps {
  activeTab: 'single' | 'project'
  query: string
  setQuery: (q: string) => void
  triggerSearch: () => void
  showFilters: boolean
  setShowFilters: React.Dispatch<React.SetStateAction<boolean>>
  onlyAvailable: boolean
  setOnlyAvailable: React.Dispatch<React.SetStateAction<boolean>>
  selectedCity: string | undefined
  setSelectedCity: React.Dispatch<React.SetStateAction<string | undefined>>
  maxPrice: number | undefined
  setMaxPrice: React.Dispatch<React.SetStateAction<number | undefined>>
  selectedBeds: number | undefined
  setSelectedBeds: React.Dispatch<React.SetStateAction<number | undefined>>
  selectedAmenities: string[]
  setSelectedAmenities: React.Dispatch<React.SetStateAction<string[]>>
  resetFilters: () => void
}

export function FilterSection({
  activeTab,
  query,
  setQuery,
  triggerSearch,
  showFilters,
  setShowFilters,
  onlyAvailable,
  setOnlyAvailable,
  selectedCity,
  setSelectedCity,
  maxPrice,
  setMaxPrice,
  selectedBeds,
  setSelectedBeds,
  selectedAmenities,
  setSelectedAmenities,
  resetFilters,
}: FilterSectionProps): React.ReactElement {
  return (
    <View className="bg-surface border-b border-border px-5 py-3.5 gap-2.5">
      <View className="flex-row gap-2.5">
        <View className="flex-1 flex-row items-center gap-2.5 bg-surface-muted border border-border rounded-xl px-3.5 py-2">
          <Ionicons name="search-outline" size={16} color="#A49389" />
          <TextInput
            className="flex-1 font-body text-xs text-fg py-0.5"
            placeholder={
              activeTab === 'single'
                ? 'Nhập địa điểm, tên căn hộ...'
                : 'Nhập tên dự án, nhà phát triển...'
            }
            value={query}
            onChangeText={setQuery}
            placeholderTextColor="#A49389"
            onSubmitEditing={triggerSearch}
            returnKeyType="search"
          />
          {query ? (
            <Pressable onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={15} color="#A49389" />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          onPress={() => setShowFilters(prev => !prev)}
          style={
            showFilters
              ? { backgroundColor: '#C65A3A', borderColor: '#C65A3A' }
              : undefined
          }
          className="h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface"
        >
          <Ionicons
            name="funnel-outline"
            size={16}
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
          {activeTab === 'single' && (
            <ChoiceChip
              label="Còn trống"
              selected={onlyAvailable}
              onPress={() => setOnlyAvailable(prev => !prev)}
            />
          )}
          <ChoiceChip
            label="TP.HCM"
            selected={selectedCity === 'TP.HCM'}
            onPress={() =>
              setSelectedCity(city =>
                city === 'TP.HCM' ? undefined : 'TP.HCM'
              )
            }
          />
          <ChoiceChip
            label="Hà Nội"
            selected={selectedCity === 'Hà Nội'}
            onPress={() =>
              setSelectedCity(city =>
                city === 'Hà Nội' ? undefined : 'Hà Nội'
              )
            }
          />
          <ChoiceChip
            label="Dưới 15tr"
            selected={maxPrice === 15}
            onPress={() =>
              setMaxPrice(price => (price === 15 ? undefined : 15))
            }
          />
          <ChoiceChip
            label="2 PN"
            selected={selectedBeds === 2}
            onPress={() =>
              setSelectedBeds(beds => (beds === 2 ? undefined : 2))
            }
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
              <Text className="font-semibold text-xs text-primary">
                Xóa bộ lọc
              </Text>
            </Pressable>
          </View>

          {/* City */}
          <View className="gap-2">
            <Text className="font-semibold text-xs text-muted">Thành phố</Text>
            <View className="flex-row gap-2">
              {['TP.HCM', 'Hà Nội'].map(city => (
                <ChoiceChip
                  key={city}
                  label={city}
                  selected={selectedCity === city}
                  onPress={() =>
                    setSelectedCity(prev => (prev === city ? undefined : city))
                  }
                />
              ))}
            </View>
          </View>

          {/* Price */}
          <View className="gap-2">
            <Text className="font-semibold text-xs text-muted">
              Giá thuê tối đa (Triệu/tháng)
            </Text>
            <View className="flex-row gap-2">
              {[15, 25, 40].map(price => (
                <ChoiceChip
                  key={price}
                  label={`Dưới ${price}tr`}
                  selected={maxPrice === price}
                  onPress={() =>
                    setMaxPrice(prev => (prev === price ? undefined : price))
                  }
                />
              ))}
            </View>
          </View>

          {/* Bedrooms */}
          <View className="gap-2">
            <Text className="font-semibold text-xs text-muted">
              Số phòng ngủ
            </Text>
            <View className="flex-row gap-2">
              {[1, 2, 3].map(beds => (
                <ChoiceChip
                  key={beds}
                  label={`${beds} PN`}
                  selected={selectedBeds === beds}
                  onPress={() =>
                    setSelectedBeds(prev => (prev === beds ? undefined : beds))
                  }
                />
              ))}
            </View>
          </View>

          {/* Amenities */}
          <View className="gap-2">
            <Text className="font-semibold text-xs text-muted">
              Tiện ích tích hợp
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {[
                { key: 'pool', label: 'Bể bơi' },
                { key: 'gym', label: 'Phòng gym' },
                { key: 'parking', label: 'Bãi đỗ xe' },
                { key: 'elevator', label: 'Thang máy' },
                { key: 'security', label: 'Bảo vệ 24/7' },
                { key: 'pets', label: 'Thú cưng' },
                { key: 'park', label: 'Công viên' },
              ].map(amenity => {
                const isSelected = selectedAmenities.includes(amenity.key)
                return (
                  <ChoiceChip
                    key={amenity.key}
                    label={amenity.label}
                    selected={isSelected}
                    onPress={() => {
                      if (isSelected) {
                        setSelectedAmenities(
                          selectedAmenities.filter(a => a !== amenity.key)
                        )
                      } else {
                        setSelectedAmenities([
                          ...selectedAmenities,
                          amenity.key,
                        ])
                      }
                    }}
                  />
                )
              })}
            </ScrollView>
          </View>

          {/* Availability - Only for Single apartments */}
          {activeTab === 'single' && (
            <View className="flex-row items-center justify-between border-t border-border pt-3">
              <Text className="font-semibold text-xs text-muted">
                Chỉ hiển thị căn hộ còn trống
              </Text>
              <Pressable
                onPress={() => setOnlyAvailable(prev => !prev)}
                className={`h-7 w-12 rounded-full p-0.5 justify-center ${
                  onlyAvailable
                    ? 'bg-success items-end'
                    : 'bg-[#E3D8D0] items-start'
                }`}
              >
                <View className="h-6 w-6 rounded-full bg-white shadow-sm" />
              </Pressable>
            </View>
          )}
        </View>
      ) : null}
    </View>
  )
}
