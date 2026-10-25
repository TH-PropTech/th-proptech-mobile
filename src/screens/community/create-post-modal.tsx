import React from 'react'
import {
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Image,
  Pressable,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Button } from '@/shared/ui/button'
import type { useCommunityState } from './use-community-state'
import { KeyboardSafeView } from '@/shared/ui/keyboard-safe-view'

const TOPIC_LABEL = {
  qa: 'Hỏi đáp',
  review: 'Đánh giá',
  roommate: 'Ở ghép',
} as const

interface CreatePostModalProps {
  state: ReturnType<typeof useCommunityState>
}

export function CreatePostModal({
  state,
}: CreatePostModalProps): React.ReactElement {
  const [showDropdown, setShowDropdown] = React.useState(false)

  const FALLBACK_PROJECTS = React.useMemo(
    () => [
      'Vinhomes Central Park',
      'Masteri Thảo Điền',
      'Sunrise City',
      'Discovery Complex',
      'Vinhomes Smart City',
      'The Sun Avenue',
    ],
    []
  )

  const projectsToSuggest = React.useMemo(() => {
    const list =
      state.availableProjects && state.availableProjects.length > 0
        ? state.availableProjects
        : FALLBACK_PROJECTS
    if (!state.projectName.trim()) return list
    return list.filter(p =>
      p.toLowerCase().includes(state.projectName.toLowerCase())
    )
  }, [state.projectName, state.availableProjects, FALLBACK_PROJECTS])

  return (
    <Modal visible={state.showCreateModal} animationType="slide" transparent>
      <KeyboardSafeView className="flex-1 justify-end bg-black/40">
        <View className="bg-white rounded-t-3xl max-h-[85%] p-6 gap-5 shadow-lg">
          <View className="flex-row items-center justify-between border-b border-border/60 pb-3">
            <Text className="font-display font-bold text-base text-fg">
              Đăng bài viết mới
            </Text>
            <TouchableOpacity onPress={() => state.setShowCreateModal(false)}>
              <Ionicons name="close" size={24} color="#7A6A61" />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            className="gap-4"
            keyboardShouldPersistTaps="handled"
          >
            <View className="gap-1.5">
              <Text className="font-semibold text-[10px] text-muted uppercase tracking-wider">
                Tiêu đề
              </Text>
              <TextInput
                value={state.title}
                onChangeText={state.setTitle}
                placeholder="Nhập tiêu đề hoặc câu hỏi..."
                className="border border-border rounded-xl px-4 py-2.5 text-xs text-fg bg-surface"
              />
            </View>

            <View className="gap-1.5">
              <Text className="font-semibold text-[10px] text-muted uppercase tracking-wider">
                Nội dung
              </Text>
              <TextInput
                value={state.content}
                onChangeText={state.setContent}
                placeholder="Mô tả chi tiết..."
                multiline
                numberOfLines={4}
                className="border border-border rounded-xl px-4 py-3 text-xs text-fg bg-surface min-h-[100px]"
                style={{ textAlignVertical: 'top' }}
              />
            </View>

            <View className="gap-1.5">
              <Text className="font-semibold text-[10px] text-muted uppercase tracking-wider">
                Chủ đề
              </Text>
              <View className="flex-row gap-2">
                {(['qa', 'review', 'roommate'] as const).map(t => (
                  <Pressable
                    key={t}
                    onPress={() => state.setTopic(t)}
                    className={`flex-1 py-2 rounded-xl border items-center ${
                      state.topic === t
                        ? 'bg-primary border-primary'
                        : 'bg-surface border-border'
                    }`}
                  >
                    <Text
                      className={`font-semibold text-xs ${state.topic === t ? 'text-white' : 'text-muted'}`}
                    >
                      {TOPIC_LABEL[t]}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View className="gap-1.5 relative z-50">
              <Text className="font-semibold text-[10px] text-muted uppercase tracking-wider">
                Tên dự án / Chung cư
              </Text>
              <TextInput
                value={state.projectName}
                onChangeText={text => {
                  state.setProjectName(text)
                  setShowDropdown(true)
                }}
                onFocus={() => setShowDropdown(true)}
                placeholder="Ví dụ: Vinhomes Central Park"
                className="border border-border rounded-xl px-4 py-2.5 text-xs text-fg bg-surface"
              />
              {showDropdown && projectsToSuggest.length > 0 && (
                <View className="absolute top-[62px] left-0 right-0 bg-white border border-border rounded-xl shadow-lg max-h-[150px] z-50 overflow-hidden">
                  <ScrollView
                    nestedScrollEnabled
                    keyboardShouldPersistTaps="handled"
                  >
                    {projectsToSuggest.map((proj, idx) => (
                      <TouchableOpacity
                        key={idx}
                        onPress={() => {
                          state.setProjectName(proj)
                          setShowDropdown(false)
                        }}
                        className="px-4 py-3 border-b border-border/40 active:bg-surface-muted"
                      >
                        <Text className="text-xs text-fg font-medium">
                          {proj}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}
            </View>

            <View className="gap-2">
              <View className="flex-row justify-between items-center">
                <Text className="font-semibold text-[10px] text-muted uppercase tracking-wider">
                  Hình ảnh ({state.images.length}/5)
                </Text>
                <Text className="text-[9px] text-muted">Max 5MB/ảnh</Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="flex-row gap-2"
              >
                {state.images.map((img, idx) => (
                  <View
                    key={idx}
                    className="relative h-16 w-16 rounded-xl overflow-hidden border border-border mr-2"
                  >
                    <Image source={{ uri: img }} className="h-full w-full" />
                    <TouchableOpacity
                      onPress={() => state.handleRemoveImage(idx)}
                      className="absolute top-1 right-1 bg-black/60 h-4 w-4 rounded-full items-center justify-center"
                    >
                      <Ionicons name="close" size={10} color="#FFF" />
                    </TouchableOpacity>
                  </View>
                ))}
                {state.images.length < 5 && (
                  <Pressable
                    onPress={state.handlePickImage}
                    className="h-16 w-16 rounded-xl border border-dashed border-border/80 bg-surface-muted/20 items-center justify-center gap-1"
                  >
                    <Ionicons name="camera-outline" size={18} color="#7A6A61" />
                    <Text className="font-body text-[8px] text-muted">
                      Thêm ảnh
                    </Text>
                  </Pressable>
                )}
              </ScrollView>
            </View>
          </ScrollView>

          <Button
            className="w-full py-3 mt-2 bg-primary"
            onPress={state.handleSubmitPost}
          >
            Gửi bài viết (Chờ duyệt)
          </Button>
        </View>
      </KeyboardSafeView>
    </Modal>
  )
}
