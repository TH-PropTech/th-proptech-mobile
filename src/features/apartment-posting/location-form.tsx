import React, { useEffect, useState } from 'react'
import {
  ScrollView,
  Text,
  View,
  Pressable,
  ActivityIndicator,
} from 'react-native'
import { TextField } from '@/shared/ui/text-field'
import { Button } from '@/shared/ui/button'
import { mobileRepository } from '@/data/repository'
import type { ProjectDetail } from '@/domain/types'
import { Ionicons } from '@expo/vector-icons'

interface LocationFormProps {
  formData: {
    city: string
    district: string
    ward: string
    street: string
    projectName: string
    projectId: string
  }
  updateFormData: (data: Partial<LocationFormProps['formData']>) => void
  onNext: () => void
}

export function LocationForm({
  formData,
  updateFormData,
  onNext,
}: LocationFormProps): React.ReactElement {
  const [projectInput, setProjectInput] = useState(formData.projectName)

  const [projects, setProjects] = useState<ProjectDetail[]>([])

  const [loadingProjects, setLoadingProjects] = useState(false)

  const [showProjectSuggestions, setShowProjectSuggestions] = useState(false)

  // Fetch project suggestions
  useEffect(() => {
    if (!projectInput || projectInput.length < 2) {
      setProjects([])
      return
    }

    const delayDebounce = setTimeout(async (): Promise<void> => {
      setLoadingProjects(true)
      try {
        const results = await mobileRepository.listProjects({
          query: projectInput,
        })
        setProjects(results)
      } catch (err) {
        console.warn('Error fetching project suggestions:', err)
      } finally {
        setLoadingProjects(false)
      }
    }, 400)

    return (): void => clearTimeout(delayDebounce)
  }, [projectInput])

  const handleSelectProject = (project: ProjectDetail): void => {
    setProjectInput(project.title)
    updateFormData({
      projectName: project.title,
      projectId: project.id,
    })
    setShowProjectSuggestions(false)
  }

  const isFormValid =
    formData.city.trim().length > 0 &&
    formData.district.trim().length > 0 &&
    formData.ward.trim().length > 0 &&
    formData.street.trim().length > 0

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: 40 }}
      className="flex-1 bg-transparent p-4"
    >
      <Text className="font-display font-bold text-lg text-fg mb-1">
        Vị trí căn hộ
      </Text>
      <Text className="font-body text-xs text-muted mb-6">
        Cung cấp thông tin địa chỉ chính xác của căn hộ để tăng độ tin cậy.
      </Text>

      <View className="gap-4">
        {/* City/Province */}
        <TextField
          label="Tỉnh / Thành phố *"
          placeholder="Ví dụ: TP. Hồ Chí Minh, Hà Nội"
          value={formData.city}
          onChangeText={text => updateFormData({ city: text })}
        />

        {/* District */}
        <TextField
          label="Quận / Huyện *"
          placeholder="Ví dụ: Bình Thạnh, Cầu Giấy"
          value={formData.district}
          onChangeText={text => updateFormData({ district: text })}
        />

        {/* Ward */}
        <TextField
          label="Phường / Xã *"
          placeholder="Ví dụ: Phường 22, Dịch Vọng"
          value={formData.ward}
          onChangeText={text => updateFormData({ ward: text })}
        />

        {/* Street & House Number */}
        <TextField
          label="Số nhà, Tên đường *"
          placeholder="Ví dụ: 208 Nguyễn Hữu Cảnh"
          value={formData.street}
          onChangeText={text => updateFormData({ street: text })}
        />

        {/* Project Name Autocomplete */}
        <View className="z-20 relative">
          <TextField
            label="Thuộc dự án (Không bắt buộc)"
            placeholder="Tìm kiếm dự án (Ví dụ: Vinhomes Central Park)"
            value={projectInput}
            onChangeText={text => {
              setProjectInput(text)
              updateFormData({ projectName: text, projectId: '' })
              setShowProjectSuggestions(true)
            }}
            onFocus={() => setShowProjectSuggestions(true)}
            onBlur={() =>
              setTimeout(() => setShowProjectSuggestions(false), 200)
            }
          />
          {showProjectSuggestions &&
            (projectInput.length >= 2 || loadingProjects) && (
              <View className="absolute top-[80px] left-0 right-0 bg-white border border-border rounded-xl shadow-lg z-55 max-h-48 overflow-hidden">
                {loadingProjects ? (
                  <View className="p-4 items-center">
                    <ActivityIndicator size="small" color="#C65A3A" />
                  </View>
                ) : projects.length === 0 ? (
                  <Pressable
                    className="p-4 border-b border-border active:bg-surface-muted"
                    onPress={() => {
                      updateFormData({
                        projectName: projectInput,
                        projectId: '',
                      })
                      setShowProjectSuggestions(false)
                    }}
                  >
                    <Text className="font-semibold text-xs text-primary">
                      {`+ Thêm dự án mới: "${projectInput}"`}
                    </Text>
                  </Pressable>
                ) : (
                  <ScrollView
                    keyboardShouldPersistTaps="handled"
                    nestedScrollEnabled
                  >
                    {projects.map(proj => (
                      <Pressable
                        key={proj.id}
                        onPress={() => handleSelectProject(proj)}
                        className="p-3 border-b border-border flex-row items-center justify-between active:bg-surface-muted"
                      >
                        <View>
                          <Text className="font-semibold text-xs text-fg">
                            {proj.title}
                          </Text>
                          <Text className="font-body text-[10px] text-muted">
                            {proj.location}
                          </Text>
                        </View>
                        <Ionicons
                          name="arrow-forward"
                          size={14}
                          color="#A49389"
                        />
                      </Pressable>
                    ))}
                  </ScrollView>
                )}
              </View>
            )}
        </View>
      </View>

      <Button
        onPress={onNext}
        disabled={!isFormValid}
        className="mt-8"
        size="lg"
      >
        Tiếp tục
      </Button>
    </ScrollView>
  )
}
