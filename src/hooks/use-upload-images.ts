import { useState } from 'react'
import { mobileRepository } from '@/data/repository'
import type { SelectedImage } from './use-image-picker'

/**
 * Each local file goes in as a React Native `{ uri, name, type }` part; the
 * api client sends FormData through XMLHttpRequest, which reads those natively
 * (Expo's fetch hangs on file parts).
 */
export function buildImagesFormData(images: SelectedImage[]): FormData {
  const formData = new FormData()
  images.forEach(img => {
    formData.append('images', {
      uri: img.uri,
      name: img.name,
      type: img.type,
    } as unknown as Blob)
  })
  return formData
}

export function useUploadImages(): {
  uploading: boolean
  progress: number
  uploadImages: (selectedImages: SelectedImage[]) => Promise<string[]>
} {
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)

  const uploadImages = async (
    selectedImages: SelectedImage[]
  ): Promise<string[]> => {
    if (selectedImages.length === 0) return []
    setUploading(true)
    setProgress(0)

    try {
      const formData = buildImagesFormData(selectedImages)

      // Simulate step-by-step upload progress for UX
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) {
            clearInterval(interval)
            return 90
          }
          return prev + 10
        })
      }, 150)

      const urls = await mobileRepository.uploadApartmentImages(formData)
      clearInterval(interval)
      setProgress(100)
      return urls
    } catch (err) {
      console.error('Failed to upload images:', err)
      throw err
    } finally {
      setUploading(false)
    }
  }

  return {
    uploading,
    progress,
    uploadImages,
  }
}
