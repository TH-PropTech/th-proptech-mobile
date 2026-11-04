import * as React from 'react'
import { View, Text, Pressable, Image } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Button } from '@/shared/ui/button'
import { cn } from '@/shared/lib/cn'

interface KycStep1Props {
  frontPreview: string
  backPreview: string
  pickCard: (type: 1 | 2, source: 'camera' | 'library') => void
  handleExtractOcr: () => void
  maintenanceMode: boolean
}

export function KycStep1({
  frontPreview,
  backPreview,
  pickCard,
  handleExtractOcr,
  maintenanceMode,
}: KycStep1Props): React.ReactElement {
  return (
    <View className="gap-5">
      {maintenanceMode ? (
        <View className="rounded-xl border border-warning/40 bg-warning-soft/20 p-4">
          <Text className="text-sm font-semibold text-fg">
            Dịch vụ eKYC đang tạm bảo trì.
          </Text>
          <Text className="mt-1 text-xs text-muted">
            Các thao tác nhập CCCD và gửi OCR đã được khóa để không phát sinh
            request giả.
          </Text>
        </View>
      ) : null}

      <View className="gap-1.5">
        <Text className="font-display font-bold text-sm text-fg">
          Bước 1: Tải ảnh thẻ CCCD
        </Text>
        <Text className="font-body text-xs text-muted leading-5">
          Vui lòng cung cấp hình ảnh mặt trước và mặt sau CCCD để trích xuất OCR
          thông tin.
        </Text>
      </View>

      {/* Card Uploaders */}
      <View className="flex-row gap-3">
        {/* Mặt trước */}
        <View className="flex-1 border border-border rounded-xl p-3 bg-white gap-2 shadow-sm">
          <View className="flex-row justify-between items-center pb-1 border-b border-border/40">
            <Text className="text-[10px] font-bold text-fg">Mặt trước</Text>
            <Text className="text-[8px] text-[#9F3F2A] font-bold">
              Bắt buộc
            </Text>
          </View>
          <View className="aspect-[4/3] rounded-lg bg-slate-50 border border-dashed border-slate-300 overflow-hidden items-center justify-center shadow-inner">
            {frontPreview ? (
              <Image
                source={{ uri: frontPreview }}
                style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
              />
            ) : (
              <Ionicons name="image-outline" size={22} color="#A49389" />
            )}
          </View>
          <PickButtons
            onCamera={() => pickCard(1, 'camera')}
            onLibrary={() => pickCard(1, 'library')}
            disabled={maintenanceMode}
          />
        </View>

        {/* Mặt sau */}
        <View className="flex-1 border border-border rounded-xl p-3 bg-white gap-2 shadow-sm">
          <View className="flex-row justify-between items-center pb-1 border-b border-border/40">
            <Text className="text-[10px] font-bold text-fg">Mặt sau</Text>
            <Text className="text-[8px] text-slate-400">Khuyến nghị</Text>
          </View>
          <View className="aspect-[4/3] rounded-lg bg-slate-50 border border-dashed border-slate-300 overflow-hidden items-center justify-center shadow-inner">
            {backPreview ? (
              <Image
                source={{ uri: backPreview }}
                style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
              />
            ) : (
              <Ionicons name="image-outline" size={22} color="#A49389" />
            )}
          </View>
          <PickButtons
            onCamera={() => pickCard(2, 'camera')}
            onLibrary={() => pickCard(2, 'library')}
            disabled={maintenanceMode}
          />
        </View>
      </View>

      <Button
        disabled={maintenanceMode || !frontPreview || !backPreview}
        onPress={handleExtractOcr}
        className={cn(
          'w-full py-3 rounded-xl',
          frontPreview && backPreview ? 'bg-[#9F3F2A]' : 'bg-slate-300'
        )}
      >
        Tiếp tục trích xuất OCR
      </Button>
    </View>
  )
}

function PickButtons({
  onCamera,
  onLibrary,
  disabled,
}: {
  onCamera: () => void
  onLibrary: () => void
  disabled: boolean
}): React.ReactElement {
  const className =
    'flex-1 flex-row items-center justify-center gap-1 py-1.5 rounded-lg border border-border bg-white active:bg-slate-50'
  return (
    <View className="flex-row gap-2">
      <Pressable
        onPress={onCamera}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel="Chụp ảnh"
        accessibilityState={{ disabled }}
        className={className}
      >
        <Ionicons name="camera" size={11} color="#9F3F2A" />
        <Text className="text-[9px] font-bold text-fg">Chụp ảnh</Text>
      </Pressable>
      <Pressable
        onPress={onLibrary}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel="Chọn ảnh"
        accessibilityState={{ disabled }}
        className={className}
      >
        <Ionicons name="images" size={11} color="#9F3F2A" />
        <Text className="text-[9px] font-bold text-fg">Chọn ảnh</Text>
      </Pressable>
    </View>
  )
}
