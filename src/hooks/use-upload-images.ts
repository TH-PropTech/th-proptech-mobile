import { File } from 'expo-file-system'
import { useState } from 'react'
import { mobileRepository } from '@/data/repository'
import type { SelectedImage } from './use-image-picker'

/**
 * Expo's fetch (global fetch) cannot send React Native's `{ uri, name, type }`
 * parts ("Unsupported FormDataPart implementation", expo/src/winter/fetch/
 * convertFormData.ts), so each local file is passed as a Blob-like `File`.
 */
export function buildImagesFormData(images: SelectedImage[]): FormData {
  const formData = new FormData()
  images.forEach(img => {
    formData.append('images', new File(img.uri) as unknown as Blob)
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
