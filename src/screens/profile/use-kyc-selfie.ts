import { useRef, useState } from 'react'
import { Alert } from 'react-native'
import { Camera, type CameraView } from 'expo-camera'
import { env } from '@/shared/config/env'
import { KYC_MAINTENANCE_MESSAGE } from '@/shared/config/kyc-maintenance'
import {
  checkKycPose,
  imageUpload,
  verifyKycFace,
  type KycFaceResult,
} from './api/kyc-api'
import { KYC_POSE_STEPS } from './lib/kyc-pose-steps'

export const FACE_SPOOF_MESSAGE =
  'Ảnh selfie nghi ngờ là ảnh chụp lại (màn hình hoặc ảnh in). Hãy chụp trực tiếp khuôn mặt của bạn, đủ sáng và không bị che.'
export const FACE_MISMATCH_MESSAGE =
  'Khuôn mặt không khớp với ảnh trên CCCD. Nguyên nhân thường gặp: selfie thiếu sáng hoặc lệch góc; ảnh mặt trước CCCD mờ, tối hoặc chói nên không thấy rõ chân dung. Hãy chụp lại selfie, hoặc quay lại chụp lại mặt trước CCCD.'
export const POSE_NOT_MATCHED_MESSAGE =
  'Chưa đúng hướng khuôn mặt. Hãy làm theo hướng dẫn rồi chụp lại bước này.'
export const POSE_NO_FACE_MESSAGE =
  'Không thấy khuôn mặt trong ảnh. Hãy đưa mặt vào khung, đủ sáng, không bị che.'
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
  const [poseStep, setPoseStep] = useState(0)
  const [isCheckingPose, setIsCheckingPose] = useState(false)
  const centerUriRef = useRef('')
  const cameraRef = useRef<CameraView>(null)
  const [isCameraActive, setIsCameraActive] = useState(false)
  // Bound to the exact images that passed, so replacing either one invalidates it.
  const [verifiedPair, setVerifiedPair] = useState<{
    front: string
    selfie: string
  } | null>(null)

  const isFaceVerified =
    verifiedPair !== null &&
    verifiedPair.front === frontPreview &&
    verifiedPair.selfie === selfiePreview

  const startCamera = async (): Promise<void> => {
    if (env.kycDemoMaintenanceMode) {
      Alert.alert(KYC_MAINTENANCE_MESSAGE)
      return
    }
    const permission = await Camera.requestCameraPermissionsAsync()
    if (!permission.granted) {
      Alert.alert(CAMERA_DENIED_MESSAGE)
      return
    }
    setFaceError('')
    setPoseStep(0)
    centerUriRef.current = ''
    setIsCameraActive(true)
  }

  /** Takes a frame from the live preview and checks it against the current direction. */
  const capture = async (): Promise<void> => {
    if (env.kycDemoMaintenanceMode) {
      Alert.alert(KYC_MAINTENANCE_MESSAGE)
      return
    }
    if (isCheckingPose) return
    const photo = await cameraRef.current?.takePictureAsync({ quality: 0.8 })
    const uri = photo?.uri
    if (!uri) return

    const step = KYC_POSE_STEPS[poseStep]
    if (!step) return

    setIsCheckingPose(true)
    setFaceError('')
    try {
      const pose = await checkKycPose(imageUpload(uri, 'pose.jpg'), step.pose)
      if (!pose.faceFound) {
        setFaceError(POSE_NO_FACE_MESSAGE)
        return
      }
      if (!pose.matches) {
        setFaceError(POSE_NOT_MATCHED_MESSAGE)
        return
      }
      if (step.pose === 'center') centerUriRef.current = uri
      if (poseStep < KYC_POSE_STEPS.length - 1) {
        setPoseStep(poseStep + 1)
        return
      }
      setSelfiePreview(centerUriRef.current)
      setIsCameraActive(false)
    } catch (error) {
      setFaceError(
        error instanceof Error
          ? error.message
          : 'Không thể kiểm tra hướng khuôn mặt. Vui lòng thử lại.'
      )
    } finally {
      setIsCheckingPose(false)
    }
  }

  const retake = (): void => {
    setSelfiePreview('')
    setFaceError('')
    setVerifiedPair(null)
    void startCamera()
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
    isCheckingPose,
    isCameraActive,
    cameraRef,
    poseStep,
    isFaceVerified,
    faceError,
    startCamera,
    capture,
    retake,
    verify,
  }
}
