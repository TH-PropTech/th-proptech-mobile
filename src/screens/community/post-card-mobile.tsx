import React from 'react'
import { Pressable, Text, View, Image, ScrollView, Alert } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import type { CommunityPost } from './use-community-state'
import { CommentsSectionMobile } from './comments-section-mobile'
import type { UserProfile } from '@/domain/types'

const ROLE_LABEL = {
  tenant: 'Khách thuê',
  landlord: 'Chủ nhà',
  staff: 'Nhân viên',
  admin: 'Admin',
} as const

const TOPIC_LABEL = {
  qa: 'Hỏi đáp',
  review: 'Đánh giá',
  roommate: 'Ở ghép',
} as const

interface PostCardMobileProps {
  post: CommunityPost
  onUpvote: (id: string) => void
  onCommentAdded?: (id: string) => void
  onDeletePost?: (id: string) => void
  onCommentRemoved?: (id: string) => void
  currentUser?: UserProfile | null | undefined
  isAuthenticated?: boolean
}

export function PostCardMobile({
  post,
  onUpvote,
  onCommentAdded,
  onDeletePost,
  onCommentRemoved,
  currentUser,
  isAuthenticated = true,
}: PostCardMobileProps): React.ReactElement {
  const [showComments, setShowComments] = React.useState(false)

  const isStaffOrAdmin = React.useMemo(() => {
    if (!currentUser) return false
    const r =
      currentUser.userType || (currentUser.roles && currentUser.roles[0]) || ''
    return r.toLowerCase() === 'staff' || r.toLowerCase() === 'admin'
  }, [currentUser])

  return (
    <View className="bg-white border border-border rounded-2xl p-4 gap-3 shadow-sm">
      {/* Author */}
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2.5 flex-1 mr-2">
          <Image
            source={{ uri: post.authorAvatar }}
            className="h-9 w-9 rounded-full"
          />
          <View className="flex-1">
            <View className="flex-row items-center gap-1.5 flex-wrap">
              <Text
                numberOfLines={1}
                className="font-bold text-xs text-fg max-w-[130px] shrink truncate"
              >
                {post.authorName}
              </Text>
              <View
                className={`px-1.5 py-0.5 rounded-md shrink-0 ${
                  post.authorRole === 'landlord'
                    ? 'bg-accent-soft'
                    : 'bg-primary-soft'
                }`}
              >
                <Text
                  className={`font-semibold text-[8px] ${
                    post.authorRole === 'landlord'
                      ? 'text-accent-DEFAULT'
                      : 'text-primary'
                  }`}
                >
                  {ROLE_LABEL[post.authorRole]}
                </Text>
              </View>
            </View>
            <Text className="font-body text-[9px] text-muted">
              {post.createdAt}
            </Text>
          </View>
        </View>
        <View className="flex-row items-center gap-2 shrink-0">
          {isStaffOrAdmin && (
            <Pressable
              onPress={() => {
                Alert.alert(
                  'Xác nhận',
                  'Bạn có chắc chắn muốn gỡ bài viết này?',
                  [
                    { text: 'Hủy', style: 'cancel' },
                    {
                      text: 'Gỡ',
                      style: 'destructive',
                      onPress: (): void => {
                        onDeletePost?.(post.id)
                      },
                    },
                  ]
                )
              }}
              className="bg-danger/10 border border-danger/20 px-2 py-0.5 rounded-full"
            >
              <Text className="text-[9px] font-bold text-danger">Gỡ bài</Text>
            </Pressable>
          )}
          <View
            className={`px-2 py-0.5 rounded-full border ${
              post.topic === 'qa'
                ? 'bg-primary-soft border-primary/15'
                : post.topic === 'review'
                  ? 'bg-success-soft border-success/15'
                  : 'bg-accent-soft border-accent/15'
            }`}
          >
            <Text
              className={`text-[9px] font-semibold ${
                post.topic === 'qa'
                  ? 'text-primary'
                  : post.topic === 'review'
                    ? 'text-success'
                    : 'text-accent-DEFAULT'
              }`}
            >
              {TOPIC_LABEL[post.topic]}
            </Text>
          </View>
        </View>
      </View>

      {/* Content */}
      <View className="gap-1">
        <Text className="font-display font-bold text-sm text-fg">
          {post.title}
        </Text>
        <Text className="font-body text-xs text-muted leading-5">
          {post.content}
        </Text>
      </View>

      {/* Images */}
      {post.images.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="flex-row gap-2 mt-1"
        >
          {post.images.map((img, idx) => (
            <Image
              key={idx}
              source={{ uri: img }}
              className="h-24 w-32 rounded-xl border border-border mr-2"
            />
          ))}
        </ScrollView>
      )}

      {/* Footer */}
      <View className="flex-row items-center justify-between border-t border-border/60 pt-3.5 mt-1">
        <View className="bg-surface-muted/40 border border-border/70 px-2.5 py-1 rounded-lg flex-row items-center gap-1.5 max-w-[55%] shrink">
          <Ionicons name="business-outline" size={12} color="#7A6A61" />
          <Text
            numberOfLines={1}
            className="font-semibold text-[10px] text-muted truncate"
          >
            {post.projectName}
          </Text>
        </View>

        <View className="flex-row items-center gap-4 shrink-0">
          <Pressable
            onPress={() => {
              if (!isAuthenticated) {
                Alert.alert(
                  'Yêu cầu đăng nhập',
                  'Vui lòng đăng nhập để thực hiện thao tác này.'
                )
                return
              }
              onUpvote(post.id)
            }}
            className={`flex-row items-center gap-1.5 px-2.5 py-1 rounded-lg ${
              post.hasUpvoted ? 'bg-primary-soft' : ''
            }`}
          >
            <Ionicons
              name={post.hasUpvoted ? 'thumbs-up' : 'thumbs-up-outline'}
              size={14}
              color={post.hasUpvoted ? '#C65A3A' : '#A49389'}
            />
            <Text
              className={`font-semibold text-xs ${post.hasUpvoted ? 'text-primary' : 'text-muted'}`}
            >
              {post.upvotes}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setShowComments(!showComments)}
            className={`flex-row items-center gap-1.5 px-2.5 py-1 rounded-lg ${
              showComments ? 'bg-primary-soft' : ''
            }`}
          >
            <Ionicons
              name={showComments ? 'chatbubble' : 'chatbubble-outline'}
              size={14}
              color={showComments ? '#C65A3A' : '#A49389'}
            />
            <Text
              className={`font-semibold text-xs ${showComments ? 'text-primary' : 'text-muted'}`}
            >
              {post.commentsCount}
            </Text>
          </Pressable>
        </View>
      </View>

      {showComments && (
        <CommentsSectionMobile
          postId={post.id}
          onCommentAdded={() => onCommentAdded?.(post.id)}
          onCommentRemoved={() => onCommentRemoved?.(post.id)}
          currentUser={currentUser}
          isAuthenticated={isAuthenticated}
        />
      )}
    </View>
  )
}
