import * as React from 'react'
import { View, Text, Pressable, Image, ActivityIndicator } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CameraView } from 'expo-camera'
import { Button } from '@/shared/ui/button'
import { KYC_POSE_STEPS } from '../lib/kyc-pose-steps'

interface KycSelfieStepProps {
  selfiePreview: string
  isVerifying: boolean
  isCheckingPose: boolean
  isCameraActive: boolean
  cameraRef: React.RefObject<CameraView | null>
  poseStep: number
  faceError: string
  maintenanceMode: boolean
  startCamera: () => void
  capture: () => void
  retake: () => void
  verify: () => void
  onBack: () => void
}

export function KycSelfieStep({
  selfiePreview,
  isVerifying,
  isCheckingPose,
  isCameraActive,
  cameraRef,
  poseStep,
  faceError,
  maintenanceMode,
  startCamera,
  capture,
  retake,
  verify,
  onBack,
}: KycSelfieStepProps): React.ReactElement {
  const hasSelfie = selfiePreview !== ''
  const instruction = KYC_POSE_STEPS[poseStep]?.instruction ?? ''
  const busy = maintenanceMode || isVerifying || isCheckingPose

  return (
    <View className="gap-5">
      {maintenanceMode ? (
        <View className="rounded-xl border border-warning/40 bg-warning-soft/20 p-4">
          <Text className="text-sm font-semibold text-fg">
            Dịch vụ eKYC đang tạm bảo trì.
          </Text>
          <Text className="mt-1 text-xs text-muted">
            Thao tác chụp và xác thực selfie đã được khóa.
          </Text>
        </View>
      ) : null}

      <View className="gap-1.5">
        <Text className="font-display font-bold text-sm text-fg">
          Bước 2: Chụp ảnh selfie
        </Text>
        <Text className="font-body text-xs text-muted leading-5">
          Nhìn thẳng vào camera, đủ sáng, không đeo kính che mắt, để khuôn mặt ở
          giữa và chiếm phần lớn khung hình. Hệ thống đối chiếu khuôn mặt với
          ảnh trên CCCD. Bạn sẽ kiểm tra và sửa thông tin trích xuất ở bước 3,
          sau khi xác thực khuôn mặt.
        </Text>
      </View>

      <View className="border border-border rounded-xl p-3 bg-white gap-3 shadow-sm">
        <View className="aspect-square rounded-lg bg-slate-50 border border-dashed border-slate-300 overflow-hidden items-center justify-center shadow-inner">
          {isCameraActive ? (
            <>
              <CameraView
                ref={cameraRef}
                facing="front"
                style={{ width: '100%', height: '100%' }}
              />
              <View
                pointerEvents="none"
                className="absolute top-2 left-0 right-0 items-center"
              >
                <Text className="rounded-full bg-black/50 px-3 py-1 text-[10px] font-bold text-white">
                  Bước {poseStep + 1}/{KYC_POSE_STEPS.length}
                </Text>
              </View>
              <View
                pointerEvents="none"
                className="absolute bottom-2 left-0 right-0 items-center"
              >
                <Text className="rounded-full bg-black/50 px-3 py-1 text-xs font-semibold text-white">
                  {instruction}
                </Text>
              </View>
            </>
          ) : hasSelfie ? (
            <Image
              source={{ uri: selfiePreview }}
              accessibilityLabel="Ảnh selfie đã chụp"
              style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
            />
          ) : (
            <Ionicons name="person-circle-outline" size={48} color="#A49389" />
          )}
        </View>

        {faceError ? (
          <View
            accessibilityRole="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-3"
          >
            <Text className="text-xs font-bold text-red-700">
              Không xác thực được khuôn mặt
            </Text>
            <Text className="mt-1 text-xs font-semibold text-red-700">
              {faceError}
            </Text>
          </View>
        ) : null}

        <Text className="text-[10px] text-muted leading-4">
          Ảnh khuôn mặt được lưu mã hóa và chỉ dùng để xác minh danh tính của
          bạn.
        </Text>

        <Pressable
          onPress={isCameraActive ? capture : hasSelfie ? retake : startCamera}
          disabled={busy}
          accessibilityState={{ disabled: busy }}
          className="flex-row items-center justify-center gap-1 py-2 rounded-lg border border-border bg-white active:bg-slate-50"
        >
          <Ionicons name="camera" size={13} color="#9F3F2A" />
          <Text className="text-[10px] font-bold text-fg">
            {isCameraActive
              ? isCheckingPose
                ? 'Đang kiểm tra...'
                : 'Chụp ảnh'
              : hasSelfie
                ? 'Chụp lại'
                : 'Mở camera'}
          </Text>
        </Pressable>
      </View>

      {isVerifying ? (
        <View className="flex-row items-center justify-center gap-2 py-2">
          <ActivityIndicator size="small" color="#9F3F2A" />
          <Text className="text-xs font-bold text-slate-500">
            Đang đối chiếu khuôn mặt với ảnh CCCD...
          </Text>
        </View>
      ) : (
        <View className="flex-row gap-3">
          <Button
            variant="secondary"
            className="flex-1 py-2.5 rounded-xl"
            onPress={onBack}
          >
            Quay lại
          </Button>
          <Button
            disabled={!hasSelfie || isCameraActive || maintenanceMode}
            className="flex-1 py-2.5 rounded-xl bg-[#9F3F2A]"
            onPress={verify}
          >
            Xác thực khuôn mặt
          </Button>
        </View>
      )}
    </View>
  )
}
