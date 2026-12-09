import { Ionicons } from '@expo/vector-icons'
import { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native'
import { themeColors } from '@/shared/config/theme'
import {
  createViewingNote,
  deleteViewingNote,
  getViewingNotes,
  type MobileViewingNote,
  type ViewingNoteRating,
} from '../api/viewing-notes-api'
import {
  buildViewingNotePayload,
  type ViewingNoteDraft,
} from './viewing-note-form'
import { KeyboardSafeView } from '@/shared/ui/keyboard-safe-view'
import { KeyboardAwareScrollView } from '@/shared/ui/keyboard-aware-scroll-view'

const RATING_FIELDS: { key: ViewingNoteRating; label: string }[] = [
  { key: 'noise', label: 'Yên tĩnh' },
  { key: 'lighting', label: 'Ánh sáng' },
  { key: 'signal', label: 'Sóng điện thoại' },
  { key: 'waterPressure', label: 'Áp lực nước' },
  { key: 'parking', label: 'Chỗ đỗ xe' },
  { key: 'neighbors', label: 'Khu dân cư' },
]

interface ViewingNoteSheetProps {
  visible: boolean
  apartmentId: string
  onClose: () => void
}

export function ViewingNoteSheet({
  visible,
  apartmentId,
  onClose,
}: ViewingNoteSheetProps): React.ReactElement {
  const [notes, setNotes] = useState<MobileViewingNote[]>([])
  const [draft, setDraft] = useState<ViewingNoteDraft>({ smell: '' })
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadNotes = useCallback(async (): Promise<void> => {
    setLoading(true)
    setError(null)
    try {
      const data = await getViewingNotes(apartmentId)
      setNotes(data.items)
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Không tải được ghi chú'
      )
    } finally {
      setLoading(false)
    }
  }, [apartmentId])

  useEffect(() => {
    if (visible) void loadNotes()
  }, [loadNotes, visible])

  const save = async (): Promise<void> => {
    setSaving(true)
    setError(null)
    try {
      await createViewingNote(buildViewingNotePayload(apartmentId, draft))
      setDraft({ smell: '' })
      await loadNotes()
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : 'Không thể lưu ghi chú'
      )
    } finally {
      setSaving(false)
    }
  }

  const remove = async (noteId: string): Promise<void> => {
    setSaving(true)
    setError(null)
    try {
      await deleteViewingNote(noteId)
      await loadNotes()
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'Không thể xóa ghi chú'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardSafeView className="flex-1 justify-end bg-black/50">
        <View className="max-h-[85%] rounded-t-3xl bg-surface p-5">
          <View className="flex-row items-center justify-between border-b border-border pb-4">
            <View>
              <Text className="font-display text-base font-bold text-fg">
                Ghi chú xem nhà
              </Text>
              <View className="mt-1 flex-row items-center gap-1">
                <Ionicons
                  name="lock-closed-outline"
                  size={12}
                  color={themeColors.muted}
                />
                <Text className="text-[11px] text-muted">Chỉ bạn xem được</Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng ghi chú"
              onPress={onClose}
              className="p-2"
            >
              <Ionicons name="close" size={22} color={themeColors.muted} />
            </Pressable>
          </View>

          <KeyboardAwareScrollView
            bottomOffset={16}
            keyboardShouldPersistTaps="handled"
            className="mt-4"
            contentContainerClassName="pb-6"
          >
            {loading ? (
              <View className="items-center py-6">
                <ActivityIndicator color={themeColors.primary} />
              </View>
            ) : notes.length ? (
              <View className="gap-2">
                {notes.map(note => (
                  <View
                    key={note._id}
                    className="flex-row items-start justify-between rounded-2xl bg-surface-muted p-3"
                  >
                    <View className="flex-1 pr-3">
                      <Text className="text-sm text-fg">
                        {note.smell || 'Ghi chú checklist'}
                      </Text>
                      <Text className="mt-1 text-[11px] text-muted">
                        Cập nhật{' '}
                        {new Date(note.updatedAt).toLocaleDateString('vi-VN')}
                      </Text>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Xóa ghi chú"
                      disabled={saving}
                      onPress={() => void remove(note._id)}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color={themeColors.danger}
                      />
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : (
              <View className="rounded-2xl bg-surface-muted p-4">
                <Text className="text-xs text-muted">
                  Chưa có ghi chú xem nhà.
                </Text>
              </View>
            )}

            <View className="mt-5 gap-3">
              <Text className="font-bold text-sm text-fg">
                Checklist lần xem này
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {RATING_FIELDS.map(field => (
                  <View
                    key={field.key}
                    className="w-[48%] rounded-xl border border-border p-3"
                  >
                    <Text className="text-[11px] text-muted">
                      {field.label}
                    </Text>
                    <View className="mt-2 flex-row gap-1">
                      {[1, 2, 3, 4, 5].map(value => (
                        <Pressable
                          key={value}
                          accessibilityRole="button"
                          accessibilityLabel={`${field.label} ${value} trên 5`}
                          onPress={() =>
                            setDraft(current => ({
                              ...current,
                              [field.key]: value,
                            }))
                          }
                          className={`h-7 w-7 items-center justify-center rounded-full ${draft[field.key] === value ? 'bg-primary' : 'bg-surface-muted'}`}
                        >
                          <Text
                            className={`text-[10px] font-bold ${draft[field.key] === value ? 'text-white' : 'text-muted'}`}
                          >
                            {value}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ))}
              </View>
              <TextInput
                accessibilityLabel="Mùi và thông gió"
                value={draft.smell}
                onChangeText={smell =>
                  setDraft(current => ({ ...current, smell }))
                }
                multiline
                maxLength={500}
                placeholder="Mùi và thông gió"
                placeholderTextColor={themeColors.muted}
                className="min-h-24 rounded-xl border border-border bg-surface-muted p-3 text-sm text-fg"
              />
              {error ? (
                <View className="rounded-xl bg-danger/10 p-3">
                  <Text className="text-xs text-danger">{error}</Text>
                </View>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Lưu ghi chú riêng tư"
                disabled={saving}
                onPress={() => void save()}
                className="flex-row items-center justify-center gap-2 rounded-xl bg-primary py-3 active:opacity-90"
              >
                {saving ? (
                  <ActivityIndicator
                    color={themeColors.onPrimary}
                    size="small"
                  />
                ) : (
                  <Ionicons
                    name="save-outline"
                    size={17}
                    color={themeColors.onPrimary}
                  />
                )}
                <Text className="text-sm font-bold text-white">
                  Lưu ghi chú riêng tư
                </Text>
              </Pressable>
              {error ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void loadNotes()}
                >
                  <Text className="text-center text-xs font-semibold text-primary">
                    Thử lại
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </KeyboardAwareScrollView>
        </View>
      </KeyboardSafeView>
    </Modal>
  )
}
