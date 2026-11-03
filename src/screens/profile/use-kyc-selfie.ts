import { useState } from 'react'
import { Alert } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { env } from '@/shared/config/env'
import { KYC_MAINTENANCE_MESSAGE } from '@/shared/config/kyc-maintenance'
import { imageUpload, verifyKycFace, type KycFaceResult } from './api/kyc-api'

export const FACE_SPOOF_MESSAGE =
  'Ảnh selfie nghi ngờ là ảnh chụp lại (màn hình hoặc ảnh in). Hãy chụp trực tiếp khuôn mặt của bạn, đủ sáng và không bị che.'
export const FACE_MISMATCH_MESSAGE =
  'Khuôn mặt không khớp với ảnh trên CCCD. Nguyên nhân thường gặp: selfie thiếu sáng hoặc lệch góc; ảnh mặt trước CCCD mờ, tối hoặc chói nên không thấy rõ chân dung. Hãy chụp lại selfie, hoặc quay lại chụp lại mặt trước CCCD.'
const CAMERA_DENIED_MESSAGE = 'Vui lòng cấp quyền truy cập camera'

/** Liveness is checked before the match so a spoof is never reported as a mismatch. */
export function describeFaceFailure(result: KycFaceResult): string | null {
  if (!result.liveness) return FACE_SPOOF_MESSAGE
  if (!result.match) return FACE_MISMATCH_MESSAGE
  return null
}

interface UseKycSelfieOptions {
  frontPreview: string
  onVerified: () => void
}

/** Selfie capture + server precheck. Submit re-verifies; this only gates the UX step. */
export function useKycSelfie({
  frontPreview,
  onVerified,
}: UseKycSelfieOptions) {
  const [selfiePreview, setSelfiePreview] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)
  const [faceError, setFaceError] = useState('')
  // Bound to the exact images that passed, so replacing either one invalidates it.
  const [verifiedPair, setVerifiedPair] = useState<{
    front: string
    selfie: string
  } | null>(null)

  const isFaceVerified =
    verifiedPair !== null &&
    verifiedPair.front === frontPreview &&
    verifiedPair.selfie === selfiePreview

  const capture = async (): Promise<void> => {
    if (env.kycDemoMaintenanceMode) {
      Alert.alert(KYC_MAINTENANCE_MESSAGE)
      return
    }
    const permission = await ImagePicker.requestCameraPermissionsAsync()
    if (!permission.granted) {
      Alert.alert(CAMERA_DENIED_MESSAGE)
      return
    }
    const result = await ImagePicker.launchCameraAsync({
      cameraType: ImagePicker.CameraType.front,
      allowsEditing: false,
      quality: 0.8,
    })
    const uri = result.assets?.[0]?.uri
    if (result.canceled || !uri) return

    setFaceError('')
    setSelfiePreview(uri)
  }

  const retake = (): void => {
    setSelfiePreview('')
    setFaceError('')
    setVerifiedPair(null)
  }

  const verify = async (): Promise<void> => {
    if (env.kycDemoMaintenanceMode) {
      Alert.alert(KYC_MAINTENANCE_MESSAGE)
      return
    }
    if (!selfiePreview || !frontPreview) {
      Alert.alert('Vui lòng chụp ảnh selfie trước khi tiếp tục')
      return
    }

    setIsVerifying(true)
    setFaceError('')
    try {
      const result = await verifyKycFace(
        imageUpload(selfiePreview, 'selfie.jpg'),
        imageUpload(frontPreview, 'front.jpg')
      )
      const failure = describeFaceFailure(result)
      if (failure) {
        setFaceError(failure)
        return
      }
      setVerifiedPair({ front: frontPreview, selfie: selfiePreview })
      onVerified()
    } catch (error) {
      setFaceError(
        error instanceof Error
          ? error.message
          : 'Không thể xác thực khuôn mặt. Vui lòng thử lại.'
      )
    } finally {
      setIsVerifying(false)
    }
  }

  return {
    selfiePreview,
    isVerifying,
    isFaceVerified,
    faceError,
    capture,
    retake,
    verify,
  }
}
