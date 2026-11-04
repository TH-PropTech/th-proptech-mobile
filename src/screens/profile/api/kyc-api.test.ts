import { beforeEach, describe, expect, it, vi } from 'vitest'

import { apiClient } from '@/shared/api/api-client'
import {
  checkKycPose,
  extractKycCards,
  getMyKyc,
  imageUpload,
  submitKyc,
  verifyKycFace,
} from './kyc-api'

vi.mock('@/shared/api/api-client', () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
}))

describe('mobile KYC API', () => {
  beforeEach(() => vi.clearAllMocks())

  it('loads the current owner KYC status', async () => {
    vi.mocked(apiClient.get).mockResolvedValue(null)
    await expect(getMyKyc()).resolves.toBeNull()
    expect(apiClient.get).toHaveBeenCalledWith('/kyc/me')
  })

  it('normalizes unsupported picker MIME values to JPEG', () => {
    expect(imageUpload('file://photo', 'photo.jpg', 'image/heic').type).toBe(
      'image/jpeg'
    )
  })

  it('runs both card OCR requests with the required multipart fields', async () => {
    vi.mocked(apiClient.post)
      .mockResolvedValueOnce({ idNumber: '079123456789' })
      .mockResolvedValueOnce({ success: true })
    const image = imageUpload('file://photo', 'photo.jpg')

    await expect(extractKycCards(image, image)).resolves.toEqual([
      { idNumber: '079123456789' },
      { success: true },
    ])

    expect(apiClient.post).toHaveBeenNthCalledWith(
      1,
      '/kyc/ocr-front',
      expect.any(FormData)
    )
    expect(apiClient.post).toHaveBeenNthCalledWith(
      2,
      '/kyc/ocr-back',
      expect.any(FormData)
    )
  })

  it('does not allow client-owned biometric results in submission fields', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ status: 'pending' })
    const image = imageUpload('file://photo', 'photo.jpg')
    await submitKyc({ idCardNumber: '079123456789' }, image, image, image)

    const body = vi.mocked(apiClient.post).mock.calls[0]?.[1] as FormData
    expect(body.get('frontCard')).not.toBeNull()
    expect(body.get('backCard')).not.toBeNull()
    expect(body.get('selfie')).not.toBeNull()
    expect(body.get('faceMatchResult')).toBeNull()
    expect(body.get('ocrMatchRate')).toBeNull()
  })

  it('sends the selfie and front card to the face-verify precheck', async () => {
    const face = {
      liveness: true,
      spoofScore: 0.1,
      match: true,
      distance: 0.4,
      threshold: 0.85,
    }
    vi.mocked(apiClient.post).mockResolvedValue(face)
    const image = imageUpload('file://photo', 'photo.jpg')

    await expect(verifyKycFace(image, image)).resolves.toEqual(face)

    expect(apiClient.post).toHaveBeenCalledWith(
      '/kyc/face-verify',
      expect.any(FormData)
    )
    const body = vi.mocked(apiClient.post).mock.calls[0]?.[1] as FormData
    expect(body.get('selfie')).not.toBeNull()
    expect(body.get('frontID')).not.toBeNull()
  })

  it('sends the frame and expected direction to face-pose', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({
      faceFound: true,
      pose: 'right',
      matches: true,
    })
    const image = imageUpload('file://photo', 'photo.jpg')

    await expect(checkKycPose(image, 'right')).resolves.toMatchObject({
      matches: true,
    })

    expect(apiClient.post).toHaveBeenCalledWith(
      '/kyc/face-pose',
      expect.any(FormData)
    )
    const body = vi.mocked(apiClient.post).mock.calls[0]?.[1] as FormData
    expect(body.get('image')).not.toBeNull()
    expect(body.get('expected')).toBe('right')
  })
})
