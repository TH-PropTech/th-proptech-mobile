import { beforeEach, describe, expect, it, vi } from 'vitest'

import { apiClient } from '@/shared/api/api-client'
import {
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

  it('sends biometric media under the provider field names', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({})
    const image = imageUpload('file://photo', 'photo.jpg')
    await verifyKycFace(image, image)

    const body = vi.mocked(apiClient.post).mock.calls[0]?.[1] as FormData
    expect(body.get('portraitImages')).not.toBeNull()
    expect(body.get('frontID')).not.toBeNull()
  })

  it('blocks card OCR network calls while demo maintenance mode is enabled', async () => {
    const image = imageUpload('file://photo', 'photo.jpg')

    await expect(extractKycCards(image, image)).rejects.toThrow(
      'eKYC đang tạm bảo trì'
    )

    expect(apiClient.post).not.toHaveBeenCalled()
  })

  it('does not allow client-owned biometric results in submission fields', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ status: 'pending' })
    const image = imageUpload('file://photo', 'photo.jpg')
    await submitKyc({ idCardNumber: '079123456789' }, image, image, image)

    const body = vi.mocked(apiClient.post).mock.calls[0]?.[1] as FormData
    expect(body.get('frontCard')).not.toBeNull()
    expect(body.get('faceMatchResult')).toBeNull()
    expect(body.get('ocrMatchRate')).toBeNull()
  })
})
