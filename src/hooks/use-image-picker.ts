import * as ImagePicker from 'expo-image-picker'
import { useState } from 'react'
import { Alert } from 'react-native'

export interface SelectedImage {
  uri: string
  name: string
  type: string
}

export function useImagePicker(): {
  images: SelectedImage[]
  setImages: React.Dispatch<React.SetStateAction<SelectedImage[]>>
  pickImage: () => Promise<void>
  takePhoto: () => Promise<void>
  removeImage: (index: number) => void
  clearImages: () => void
} {
  const [images, setImages] = useState<SelectedImage[]>([])

  const requestPermissions = async (): Promise<boolean> => {
    const cameraRollStatus =
      await ImagePicker.requestMediaLibraryPermissionsAsync()
    const cameraStatus = await ImagePicker.requestCameraPermissionsAsync()
    return cameraRollStatus.granted && cameraStatus.granted
  }

  const pickImage = async (): Promise<void> => {
    const hasPermission = await requestPermissions()
    if (!hasPermission) {
      Alert.alert(
        'Quyền truy cập',
        'Cần quyền truy cập máy ảnh và thư viện để chụp/chọn ảnh.',
        [{ text: 'Đóng', style: 'cancel' }]
      )
      return
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.8,
      })

      if (!result.canceled && result.assets) {
        const newImages = result.assets.map(asset => {
          const uri = asset.uri
          const name = uri.split('/').pop() || `image_${Date.now()}.jpg`
          const type = asset.mimeType || 'image/jpeg'
          return { uri, name, type }
        })
        setImages(prev => [...prev, ...newImages])
      }
    } catch (err) {
      console.warn('Error picking image:', err)
    }
  }

  const takePhoto = async (): Promise<void> => {
    const hasPermission = await requestPermissions()
    if (!hasPermission) {
      Alert.alert(
        'Quyền truy cập',
        'Cần quyền truy cập máy ảnh để chụp hình.',
        [{ text: 'Đóng', style: 'cancel' }]
      )
      return
    }

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
      })

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0]!
        const uri = asset.uri
        const name = uri.split('/').pop() || `image_${Date.now()}.jpg`
        const type = asset.mimeType || 'image/jpeg'
        const newImage = { uri, name, type }
        setImages(prev => [...prev, newImage])
      }
    } catch (err) {
      console.warn('Error taking photo:', err)
    }
  }

  const removeImage = (index: number): void => {
    setImages(prev => prev.filter((_, i) => i !== index))
  }

  const clearImages = (): void => {
    setImages([])
  }

  return {
    images,
    setImages,
    pickImage,
    takePhoto,
    removeImage,
    clearImages,
  }
}
