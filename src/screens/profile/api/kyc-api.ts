import { File } from 'expo-file-system'
import { apiClient } from '@/shared/api/api-client'
import { env } from '../../../shared/config/env'
import { assertKycAvailable } from '../../../shared/config/kyc-maintenance'

/**
 * OCR, face matching and submit run on the eKYC service (CPU only) and take far longer than the
 * client's 15 s default, which aborts the request as "Fetch request has been canceled".
 */
const KYC_REQUEST_TIMEOUT_MS = 60_000

export interface KycImageUpload {
  uri: string
  name: string
  type: 'image/jpeg' | 'image/png'
}

export interface KycOcrFrontResult {
  idNumber: string
  fullName: string
  dob: string
  gender: string
  nationality: string
  birthplace?: string
  address?: string
}

export interface KycOcrBackResult {
  success: boolean
  data?: { address?: string; issueDate?: string; placeOfBirth?: string }
}

export interface KycFaceResult {
  liveness: boolean
  spoofScore: number
  match: boolean
  distance: number
  threshold: number
}

export interface MyKycRecord {
  status: 'pending' | 'verified' | 'rejected'
  fullName?: string
  idCardNumber: string
  dateOfBirth?: string
  gender?: string
  nationality?: string
  placeOfOrigin?: string
  placeOfResidence?: string
  issueDate?: string
  placeOfIssue?: string
}

export function getMyKyc(): Promise<MyKycRecord | null> {
  return apiClient.get('/kyc/me')
}

/**
 * Expo's fetch cannot send React Native's `{ uri, name, type }` parts ("Unsupported FormDataPart
 * implementation"), so the local file is passed as a Blob-like `File` instead.
 */
function appendImage(
  formData: FormData,
  field: string,
  image: KycImageUpload
): void {
  formData.append(field, new File(image.uri) as unknown as Blob)
}

export function extractKycFront(
  image: KycImageUpload
): Promise<KycOcrFrontResult> {
  assertKycAvailable(env.kycDemoMaintenanceMode)
  const formData = new FormData()
  appendImage(formData, 'frontID', image)
  return apiClient.post('/kyc/ocr-front', formData, {
    timeoutMs: KYC_REQUEST_TIMEOUT_MS,
  })
}

export function extractKycBack(
  image: KycImageUpload
): Promise<KycOcrBackResult> {
  assertKycAvailable(env.kycDemoMaintenanceMode)
  const formData = new FormData()
  appendImage(formData, 'backID', image)
  return apiClient.post('/kyc/ocr-back', formData, {
    timeoutMs: KYC_REQUEST_TIMEOUT_MS,
  })
}

export async function extractKycCards(
  front: KycImageUpload,
  back: KycImageUpload
): Promise<[KycOcrFrontResult, KycOcrBackResult]> {
  const frontResult = await extractKycFront(front)
  const backResult = await extractKycBack(back)
  return [frontResult, backResult]
}

export function verifyKycFace(
  selfie: KycImageUpload,
  frontCard: KycImageUpload
): Promise<KycFaceResult> {
  assertKycAvailable(env.kycDemoMaintenanceMode)
  const formData = new FormData()
  appendImage(formData, 'selfie', selfie)
  appendImage(formData, 'frontID', frontCard)
  return apiClient.post('/kyc/face-verify', formData, {
    timeoutMs: KYC_REQUEST_TIMEOUT_MS,
  })
}

export type KycPose = 'center' | 'left' | 'right' | 'up'

export interface KycPoseResult {
  faceFound: boolean
  pose: KycPose | null
  matches: boolean
}

export function checkKycPose(
  image: KycImageUpload,
  expected: KycPose
): Promise<KycPoseResult> {
  assertKycAvailable(env.kycDemoMaintenanceMode)
  const formData = new FormData()
  appendImage(formData, 'image', image)
  formData.append('expected', expected)
  return apiClient.post('/kyc/face-pose', formData, {
    timeoutMs: KYC_REQUEST_TIMEOUT_MS,
  })
}

export function submitKyc(
  fields: Record<string, string>,
  frontCard: KycImageUpload,
  backCard: KycImageUpload,
  selfie: KycImageUpload
): Promise<{ status: 'pending' }> {
  assertKycAvailable(env.kycDemoMaintenanceMode)
  const formData = new FormData()
  Object.entries(fields).forEach(([key, value]) => formData.append(key, value))
  appendImage(formData, 'frontCard', frontCard)
  appendImage(formData, 'backCard', backCard)
  appendImage(formData, 'selfie', selfie)
  return apiClient.post('/kyc/submit', formData, {
    timeoutMs: KYC_REQUEST_TIMEOUT_MS,
  })
}

export function imageUpload(
  uri: string,
  name: string,
  mimeType = 'image/jpeg'
): KycImageUpload {
  return {
    uri,
    name,
    type: mimeType === 'image/png' ? 'image/png' : 'image/jpeg',
  }
}
