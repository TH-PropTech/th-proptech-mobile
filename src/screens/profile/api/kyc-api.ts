import { apiClient } from '@/shared/api/api-client'
import { env } from '../../../shared/config/env'
import { assertKycAvailable } from '../../../shared/config/kyc-maintenance'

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

function appendImage(
  formData: FormData,
  field: string,
  image: KycImageUpload
): void {
  formData.append(field, image as unknown as Blob)
}

export function extractKycFront(
  image: KycImageUpload
): Promise<KycOcrFrontResult> {
  assertKycAvailable(env.kycDemoMaintenanceMode)
  const formData = new FormData()
  appendImage(formData, 'frontID', image)
  return apiClient.post('/kyc/ocr-front', formData)
}

export function extractKycBack(
  image: KycImageUpload
): Promise<KycOcrBackResult> {
  assertKycAvailable(env.kycDemoMaintenanceMode)
  const formData = new FormData()
  appendImage(formData, 'backID', image)
  return apiClient.post('/kyc/ocr-back', formData)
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
  return apiClient.post('/kyc/face-verify', formData)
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
  return apiClient.post('/kyc/face-pose', formData)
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
  return apiClient.post('/kyc/submit', formData)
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
