import * as React from 'react'
import { View, Text, Pressable, Image } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Button } from '@/shared/ui/button'
import { cn } from '@/shared/lib/cn'

interface KycStep2Props {
  selfiePreview: string
  simulateCapture: (type: 3) => void
  setCurrentStep: (step: 1 | 2 | 3) => void
  handleVerifyFace: () => void
}

export function KycStep2({
  selfiePreview,
  simulateCapture,
  setCurrentStep,
  handleVerifyFace,
}: KycStep2Props): React.ReactElement {
  return (
    <View className="gap-5 items-center justify-center">
      <View className="gap-1.5 w-full text-center">
        <Text className="font-display font-bold text-sm text-fg text-center">
          Bước 2: Xác thực thực thể sống (Liveness)
        </Text>
        <Text className="font-body text-xs text-muted leading-5 text-center px-4">
          Chụp chân dung selfie cận cảnh khuôn mặt để đối khớp với CCCD đã tải
          lên.
        </Text>
      </View>

      <View className="h-44 w-44 rounded-full overflow-hidden border-4 border-[#9F3F2A]/30 bg-slate-50 items-center justify-center shadow-inner relative">
        {selfiePreview ? (
          <Image
            source={{ uri: selfiePreview }}
            style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
          />
        ) : (
          <Ionicons name="person-outline" size={48} color="#A49389" />
        )}
        {!selfiePreview && (
          <View className="absolute inset-2.5 rounded-full border-2 border-dashed border-[#9F3F2A]/50" />
        )}
      </View>

      <Pressable
        onPress={() => simulateCapture(3)}
        className="flex-row items-center justify-center gap-1.5 px-6 py-2.5 rounded-full border border-border bg-white active:bg-slate-50 shadow-sm"
      >
        <Ionicons name="camera" size={14} color="#9F3F2A" />
        <Text className="text-xs font-bold text-fg">Bật camera & chụp</Text>
      </Pressable>

      <View className="flex-row gap-3 w-full pt-4 border-t border-slate-100">
        <Button
          variant="secondary"
          className="flex-1 py-2.5 rounded-xl"
          onPress={() => setCurrentStep(1)}
        >
          Quay lại
        </Button>
        <Button
          disabled={!selfiePreview}
          className={cn(
            'flex-1 py-2.5 rounded-xl',
            selfiePreview ? 'bg-[#9F3F2A]' : 'bg-slate-300'
          )}
          onPress={handleVerifyFace}
        >
          Xác thực khuôn mặt
        </Button>
      </View>
    </View>
  )
}
