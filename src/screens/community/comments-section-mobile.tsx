/* eslint-disable no-console */
import React, { useState, useEffect, useCallback } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { apiClient } from '@/shared/api/api-client'
import type { UserProfile } from '@/domain/types'

interface BackendCommentResponse {
  _id?: string
  id?: string
  parentId?: string | null
  authorName: string
  authorRole: 'tenant' | 'landlord' | 'staff'
  content: string
  createdAt: string
}

interface FrontendComment {
  id: string
  parentId: string | null
  authorName: string
  authorRole: 'tenant' | 'landlord' | 'staff'
  content: string
  createdAt: string
}

interface CommentsSectionMobileProps {
  postId: string
  onCommentAdded: () => void
  onCommentRemoved?: () => void
  currentUser?: UserProfile | null | undefined
  isAuthenticated?: boolean
}

const ROLE_LABEL = {
  tenant: 'Khách thuê',
  landlord: 'Chủ nhà',
  staff: 'Đội ngũ TH',
} as const

function formatCommentTime(dateStr: string): string {
  try {
    const date = new Date(dateStr)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    if (diffMs < 0) return 'Vừa xong'
    const diffMins = Math.floor(diffMs / (1000 * 60))
    if (diffMins < 1) return 'Vừa xong'
    if (diffMins < 60) return `${diffMins} phút trước`
    const diffHours = Math.floor(diffMins / 60)
    if (diffHours < 24) return `${diffHours} giờ trước`
    const diffDays = Math.floor(diffHours / 24)
    return `${diffDays} ngày trước`
  } catch {
    return 'Vừa xong'
  }
}

export function CommentsSectionMobile({
  postId,
  onCommentAdded,
  onCommentRemoved,
  currentUser,
  isAuthenticated = true,
}: CommentsSectionMobileProps): React.ReactElement {
  const [comments, setComments] = useState<FrontendComment[]>([])
  const [loading, setLoading] = useState(true)
  const [newCommentText, setNewCommentText] = useState('')
  const [replyToId, setReplyToId] = useState<string | null>(null)
  const [replyText, setReplyText] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const isStaffOrAdmin = React.useMemo(() => {
    if (!currentUser) return false
    const r =
      currentUser.userType || (currentUser.roles && currentUser.roles[0]) || ''
    return r.toLowerCase() === 'staff' || r.toLowerCase() === 'admin'
  }, [currentUser])

  const handleDeleteComment = async (commentId: string): Promise<void> => {
    Alert.alert('Xác nhận', 'Bạn có chắc chắn muốn gỡ bình luận này?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Gỡ',
        style: 'destructive',
        onPress: async (): Promise<void> => {
          try {
            await apiClient.delete(`/community/comments/${commentId}`)
            setComments(prev =>
              prev.filter(c => c.id !== commentId && c.parentId !== commentId)
            )
            onCommentRemoved?.()
          } catch (err) {
            console.warn('Failed to delete comment in mobile:', err)
            setComments(prev =>
              prev.filter(c => c.id !== commentId && c.parentId !== commentId)
            )
            onCommentRemoved?.()
          }
        },
      },
    ])
  }

  const loadComments = useCallback(async (): Promise<void> => {
    try {
      setLoading(true)
      const data = await apiClient.get<BackendCommentResponse[]>(
        `/community/posts/${postId}/comments`
      )
      const mapped = data.map(c => ({
        id: c._id || c.id || '',
        parentId: c.parentId || null,
        authorName: c.authorName,
        authorRole: c.authorRole || 'tenant',
        content: c.content,
        createdAt: formatCommentTime(c.createdAt),
      }))
      setComments(mapped)
    } catch (err) {
      console.warn('Failed to load comments in mobile:', err)
    } finally {
      setLoading(false)
    }
  }, [postId])

  useEffect(() => {
    let active = true
    const fetchComments = async (): Promise<void> => {
      await Promise.resolve()
      if (active) {
        loadComments()
      }
    }
    fetchComments()
    return (): void => {
      active = false
    }
  }, [loadComments])

  const handleSubmitComment = async (
    parentId: string | null = null
  ): Promise<void> => {
    const text = parentId ? replyText : newCommentText
    if (!text.trim() || submitting) return

    try {
      setSubmitting(true)
      const newComment = await apiClient.post<BackendCommentResponse>(
        `/community/posts/${postId}/comments`,
        {
          content: text.trim(),
          parentId,
        }
      )

      const mappedComment: FrontendComment = {
        id: newComment._id || newComment.id || '',
        parentId: newComment.parentId || null,
        authorName: newComment.authorName,
        authorRole: newComment.authorRole || 'tenant',
        content: newComment.content,
        createdAt: 'Vừa xong',
      }

      setComments(prev => [...prev, mappedComment])
      onCommentAdded()

      if (parentId) {
        setReplyText('')
        setReplyToId(null)
      } else {
        setNewCommentText('')
      }
    } catch (err) {
      console.warn('Failed to submit comment in mobile:', err)
      Alert.alert('Lỗi', 'Không thể gửi bình luận. Vui lòng thử lại!')
    } finally {
      setSubmitting(false)
    }
  }

  // Recursive renderer for nested comments on mobile
  const renderCommentTree = (
    parentId: string | null = null,
    depth = 0
  ): React.ReactNode => {
    const levelComments = comments.filter(c => c.parentId === parentId)
    if (levelComments.length === 0) return null

    return (
      <View
        className={`gap-3 ${
          depth > 0 ? 'mt-2.5 pl-3 border-l border-border/80 ml-2.5' : ''
        }`}
      >
        {levelComments.map(comment => {
          const isReplying = replyToId === comment.id
          return (
            <View key={comment.id} className="gap-1.5">
              <View className="bg-surface-muted/30 border border-border/40 p-3 rounded-2xl">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-1.5 flex-1 mr-2">
                    <Text
                      numberOfLines={1}
                      className="text-xs font-bold text-fg max-w-[120px] shrink truncate"
                    >
                      {comment.authorName}
                    </Text>
                    <View
                      className={`px-1.5 py-0.5 rounded-md shrink-0 ${
                        comment.authorRole === 'staff'
                          ? 'bg-danger/10'
                          : comment.authorRole === 'landlord'
                            ? 'bg-accent-soft'
                            : 'bg-primary-soft'
                      }`}
                    >
                      <Text
                        className={`font-semibold text-[8px] ${
                          comment.authorRole === 'staff'
                            ? 'text-danger'
                            : comment.authorRole === 'landlord'
                              ? 'text-accent-DEFAULT'
                              : 'text-primary'
                        }`}
                      >
                        {ROLE_LABEL[comment.authorRole] || 'Khách thuê'}
                      </Text>
                    </View>
                  </View>
                  <Text className="text-[9px] text-muted shrink-0">
                    {comment.createdAt}
                  </Text>
                </View>

                <Text className="text-[11px] text-muted mt-1 leading-4">
                  {comment.content}
                </Text>

                {/* Actions */}
                <View className="flex-row items-center gap-3">
                  {isAuthenticated && (
                    <TouchableOpacity
                      onPress={() => {
                        if (isReplying) {
                          setReplyToId(null)
                        } else {
                          setReplyToId(comment.id)
                          setReplyText('')
                        }
                      }}
                      className="mt-2.5 flex-row items-center gap-1"
                    >
                      <Ionicons
                        name="chatbubble-outline"
                        size={10}
                        color="#C65A3A"
                      />
                      <Text className="text-[10px] font-bold text-primary">
                        Trả lời
                      </Text>
                    </TouchableOpacity>
                  )}
                  {isStaffOrAdmin && (
                    <TouchableOpacity
                      onPress={() => handleDeleteComment(comment.id)}
                      className="mt-2.5 flex-row items-center gap-1"
                    >
                      <Ionicons
                        name="trash-outline"
                        size={10}
                        color="#DC2626"
                      />
                      <Text className="text-[10px] font-bold text-danger">
                        Gỡ
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {/* Reply Input */}
              {isReplying && (
                <View className="flex-row items-center gap-2 mt-1 pl-3">
                  <TextInput
                    placeholder={`Trả lời ${comment.authorName}...`}
                    value={replyText}
                    onChangeText={setReplyText}
                    className="flex-1 bg-white border border-border px-3 py-1.5 rounded-xl text-xs"
                    autoFocus
                  />
                  <TouchableOpacity
                    disabled={!replyText.trim() || submitting}
                    onPress={() => handleSubmitComment(comment.id)}
                    className="bg-primary px-3 py-1.5 rounded-xl justify-center items-center"
                  >
                    <Text className="text-white text-xs font-bold">Gửi</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setReplyToId(null)}
                    className="border border-border px-2.5 py-1.5 rounded-xl justify-center items-center bg-white"
                  >
                    <Text className="text-muted text-xs font-bold">Hủy</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Render Nested Children */}
              {renderCommentTree(comment.id, depth + 1)}
            </View>
          )
        })}
      </View>
    )
  }

  return (
    <View className="border-t border-border/40 pt-4 mt-3 gap-3.5">
      <Text className="text-xs font-bold text-fg uppercase tracking-wider">
        Bình luận ({comments.length})
      </Text>

      {/* Main input */}
      {isAuthenticated ? (
        <View className="flex-row items-center gap-2 bg-white border border-border rounded-xl px-3 py-1">
          <TextInput
            placeholder="Viết bình luận công khai..."
            value={newCommentText}
            onChangeText={setNewCommentText}
            className="flex-1 text-xs py-1.5"
          />
          <TouchableOpacity
            disabled={!newCommentText.trim() || submitting}
            onPress={() => handleSubmitComment(null)}
            className="bg-primary px-3 py-1.5 rounded-lg justify-center items-center"
          >
            <Text className="text-white text-xs font-bold">Gửi</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View className="flex-row items-center gap-2 bg-surface-muted/30 border border-border/60 rounded-xl px-3 py-2.5">
          <Ionicons name="lock-closed-outline" size={14} color="#7A6A61" />
          <Text className="text-xs text-muted">
            Vui lòng đăng nhập để bình luận.
          </Text>
        </View>
      )}

      {/* Comments tree */}
      {loading ? (
        <ActivityIndicator size="small" color="#C65A3A" className="py-4" />
      ) : comments.length === 0 ? (
        <Text className="text-[11px] text-muted text-center py-4">
          Chưa có bình luận nào. Hãy chia sẻ ý kiến đầu tiên!
        </Text>
      ) : (
        renderCommentTree(null, 0)
      )}
    </View>
  )
}
