import { createElement } from 'react'
import { act, create } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mobileRepository } from '@/data/repository'
import { buildImagesFormData, useUploadImages } from './use-upload-images'

vi.mock('@/data/repository', () => ({
  mobileRepository: { uploadApartmentImages: vi.fn() },
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const img = (n: number): { uri: string; name: string; type: string } => ({
  uri: `file:///p${n}.jpg`,
  name: `p${n}.jpg`,
  type: 'image/jpeg',
})

function mount(): () => ReturnType<typeof useUploadImages> {
  let latest: ReturnType<typeof useUploadImages> | undefined
  function Harness(): null {
    latest = useUploadImages()
    return null
  }
  act(() => {
    create(createElement(Harness))
  })
  return () => latest as ReturnType<typeof useUploadImages>
}

describe('useUploadImages', () => {
  beforeEach(() => vi.clearAllMocks())

  it('appends each image as a uri/name/type part under "images"', () => {
    const append = vi.spyOn(FormData.prototype, 'append')
    buildImagesFormData([img(1), img(2)])
    const calls = append.mock.calls as unknown as [
      string,
      { uri: string; name: string; type: string },
    ][]
    expect(calls.map(c => c[0])).toEqual(['images', 'images'])
    expect(calls.map(c => c[1])).toEqual([img(1), img(2)])
    append.mockRestore()
  })

  it('uploads and returns urls', async () => {
    vi.mocked(mobileRepository.uploadApartmentImages).mockResolvedValue(['u1'])
    const hook = mount()
    let urls: string[] = []
    await act(async () => {
      urls = await hook().uploadImages([img(1)])
    })
    expect(urls).toEqual(['u1'])
    expect(mobileRepository.uploadApartmentImages).toHaveBeenCalledTimes(1)
  })

  it('returns [] without calling the API for no images', async () => {
    const hook = mount()
    await expect(hook().uploadImages([])).resolves.toEqual([])
    expect(mobileRepository.uploadApartmentImages).not.toHaveBeenCalled()
  })

  it('rethrows upload errors and resets uploading', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(mobileRepository.uploadApartmentImages).mockRejectedValue(
      new Error('boom')
    )
    const hook = mount()
    await act(async () => {
      await expect(hook().uploadImages([img(1)])).rejects.toThrow('boom')
    })
    expect(hook().uploading).toBe(false)
  })
})
