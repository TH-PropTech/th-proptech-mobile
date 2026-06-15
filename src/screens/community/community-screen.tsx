import React from 'react'
import {
  ScrollView,
  Text,
  View,
  Pressable,
  Modal,
  TextInput,
  Image,
  TouchableOpacity,
  Switch,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { Button } from '@/shared/ui/button'
import { useCommunityState, type CommunityPost } from './use-community-state'

const ROLE_LABEL = {
  tenant: 'Khách thuê',
  landlord: 'Chủ nhà',
  staff: 'Admin',
} as const
const TOPIC_LABEL = {
  qa: 'Hỏi đáp',
  review: 'Đánh giá',
  roommate: 'Ở ghép',
} as const

export function CommunityScreen(): React.ReactElement {
  const state = useCommunityState()
  const [activeTab, setActiveTab] = React.useState<
    'public' | 'my-posts' | 'moderation'
  >('public')

  React.useEffect(() => {
    if (state.showMyPosts) {
      setActiveTab('my-posts')
    } else if (activeTab === 'my-posts') {
      setActiveTab('public')
    }
  }, [state.showMyPosts])

  React.useEffect(() => {
    if (!state.isStaffDemo && activeTab === 'moderation') {
      setActiveTab('public')
    }
  }, [state.isStaffDemo, activeTab])

  return (
    <Screen scroll={false} padded={false}>
      <View className="px-5">
        <AppHeader title="Cộng đồng" />
      </View>

      {/* Community / My Posts / Moderation Tabs */}
      <View className="flex-row border-b border-border bg-white px-5">
        <Pressable
          onPress={() => {
            setActiveTab('public')
            state.setShowMyPosts(false)
          }}
          className="flex-1 py-3 items-center"
          style={{
            borderBottomWidth: 2,
            borderBottomColor:
              activeTab === 'public' ? '#C65A3A' : 'transparent',
          }}
        >
          <Text
            className={`font-bold text-xs ${activeTab === 'public' ? 'text-primary' : 'text-muted'}`}
          >
            Cộng đồng
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            setActiveTab('my-posts')
            state.setShowMyPosts(true)
          }}
          className="flex-1 py-3 items-center"
          style={{
            borderBottomWidth: 2,
            borderBottomColor:
              activeTab === 'my-posts' ? '#C65A3A' : 'transparent',
          }}
        >
          <Text
            className={`font-bold text-xs ${activeTab === 'my-posts' ? 'text-primary' : 'text-muted'}`}
          >
            Của tôi ({state.myTotalCount})
          </Text>
        </Pressable>

        {state.isStaffDemo && (
          <Pressable
            onPress={() => {
              setActiveTab('moderation')
            }}
            className="flex-1 py-3 items-center flex-row justify-center gap-1.5"
            style={{
              borderBottomWidth: 2,
              borderBottomColor:
                activeTab === 'moderation' ? '#D9534F' : 'transparent',
            }}
          >
            <Text
              className={`font-bold text-xs ${activeTab === 'moderation' ? 'text-danger' : 'text-muted'}`}
            >
              Duyệt bài
            </Text>
            {state.pendingPosts.length > 0 && (
              <View className="bg-danger/10 px-1.5 py-0.5 rounded-full">
                <Text className="text-danger text-[8px] font-extrabold">
                  {state.pendingPosts.length}
                </Text>
              </View>
            )}
          </Pressable>
        )}
      </View>

      {/* Topic Filter Tabs & Create Post Button */}
      {activeTab !== 'moderation' && (
        <View className="flex-row items-center border-b border-border bg-surface px-5 py-2.5 justify-between">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="flex-row gap-2 flex-1 mr-3"
          >
            {[
              { id: 'all' as const, label: 'Tất cả' },
              { id: 'qa' as const, label: 'Hỏi đáp' },
              { id: 'review' as const, label: 'Đánh giá' },
              { id: 'roommate' as const, label: 'Ở ghép' },
            ].map(item => (
              <Pressable
                key={item.id}
                onPress={() => state.setTopicFilter(item.id)}
                className={`px-4 py-2 rounded-full border mr-2 ${
                  state.topicFilter === item.id
                    ? 'bg-primary border-primary'
                    : 'bg-surface-muted/30 border-border/80'
                }`}
              >
                <Text
                  className={`font-semibold text-xs ${
                    state.topicFilter === item.id ? 'text-white' : 'text-muted'
                  }`}
                >
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          <TouchableOpacity
            onPress={() => state.setShowCreateModal(true)}
            className="bg-primary h-8 w-8 rounded-full items-center justify-center shadow-sm"
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      )}

      <ScrollView
        showsVerticalScrollIndicator={false}
        className="flex-1 bg-transparent"
      >
        <View className="px-4 py-5 gap-4">
          {/* Banner Alert for Pending posts when staff mode is enabled but we're on public/my-posts tab */}
          {state.isStaffDemo &&
            state.pendingPosts.length > 0 &&
            activeTab !== 'moderation' && (
              <View className="border border-dashed border-danger/30 bg-danger-soft/20 rounded-2xl p-4 flex-row items-center justify-between gap-3">
                <View className="flex-1 gap-1">
                  <Text className="font-display font-bold text-xs text-danger">
                    Có bài viết chờ phê duyệt
                  </Text>
                  <Text className="font-body text-[11px] text-muted">
                    Có {state.pendingPosts.length} bài viết đang chờ bạn kiểm
                    duyệt.
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setActiveTab('moderation')}
                  className="bg-danger px-3 py-2 rounded-xl"
                >
                  <Text className="text-white text-xs font-bold">
                    Duyệt ngay
                  </Text>
                </TouchableOpacity>
              </View>
            )}

          {/* Feed Content */}
          {activeTab === 'moderation' ? (
            state.pendingPosts.length === 0 ? (
              <View className="bg-white border border-border border-dashed rounded-2xl p-8 items-center justify-center">
                <Ionicons name="shield-checkmark" size={32} color="#48C774" />
                <Text className="font-display font-bold text-xs text-fg mt-2">
                  Đã duyệt hết bài viết
                </Text>
                <Text className="font-body text-[11px] text-muted mt-1 text-center">
                  Không còn bài viết nào đang chờ kiểm duyệt.
                </Text>
              </View>
            ) : (
              state.pendingPosts.map(p => (
                <View
                  key={p.id}
                  className="bg-white border border-border rounded-xl p-4 gap-3 shadow-sm"
                >
                  <View className="flex-row items-center gap-2.5">
                    <Image
                      source={{ uri: p.authorAvatar }}
                      className="h-7 w-7 rounded-full"
                    />
                    <Text className="font-bold text-xs text-fg flex-1">
                      {p.authorName}
                    </Text>
                    <View className="bg-warning-soft px-2 py-0.5 rounded border border-warning/20">
                      <Text className="text-[9px] font-semibold text-warning">
                        Chờ duyệt
                      </Text>
                    </View>
                  </View>
                  <Text className="font-bold text-sm text-fg">{p.title}</Text>
                  <Text
                    className="font-body text-xs text-muted"
                    numberOfLines={2}
                  >
                    {p.content}
                  </Text>
                  <View className="flex-row gap-2.5 pt-1">
                    <Button
                      className="flex-1"
                      variant="secondary"
                      onPress={() => state.handleReject(p.id)}
                    >
                      Từ chối
                    </Button>
                    <Button
                      className="flex-1 bg-success"
                      onPress={() => state.handleApprove(p.id)}
                    >
                      Duyệt
                    </Button>
                  </View>
                </View>
              ))
            )
          ) : state.approvedPosts.length === 0 ? (
            <View className="bg-white border border-border border-dashed rounded-2xl p-8 items-center">
              <Ionicons name="chatbubbles-outline" size={32} color="#A49389" />
              <Text className="font-body text-xs text-muted mt-2">
                Chưa có thảo luận nào.
              </Text>
            </View>
          ) : (
            state.approvedPosts.map(p => (
              <PostCardMobile
                key={p.id}
                post={p}
                onUpvote={state.handleUpvote}
              />
            ))
          )}

          {/* Staff Demo Toggle - Kept inside ScrollView for testing ease */}
          <View className="flex-row items-center justify-between bg-surface-muted/30 border border-dashed border-border rounded-xl px-4 py-3 mt-4">
            <View className="flex-row items-center gap-2">
              <Text className="font-semibold text-[10px] text-muted uppercase tracking-wider">
                Demo Nhân viên
              </Text>
              {state.pendingPosts.length > 0 && (
                <View className="bg-danger h-4 w-4 rounded-full items-center justify-center">
                  <Text className="text-white text-[8px] font-bold">
                    {state.pendingPosts.length}
                  </Text>
                </View>
              )}
            </View>
            <Switch
              value={state.isStaffDemo}
              onValueChange={state.setIsStaffDemo}
              trackColor={{ false: '#E5DDD5', true: '#C65A3A' }}
              thumbColor="#fff"
            />
          </View>
        </View>
      </ScrollView>

      {/* Create Post Modal */}
      <CreatePostModal state={state} />
    </Screen>
  )
}

/* ─── Post Card ─── */
function PostCardMobile({
  post,
  onUpvote,
}: {
  post: CommunityPost
  onUpvote: (id: string) => void
}): React.ReactElement {
  return (
    <View className="bg-white border border-border rounded-2xl p-4 gap-3 shadow-sm">
      {/* Author */}
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2.5">
          <Image
            source={{ uri: post.authorAvatar }}
            className="h-9 w-9 rounded-full"
          />
          <View>
            <View className="flex-row items-center gap-1.5">
              <Text className="font-bold text-xs text-fg">
                {post.authorName}
              </Text>
              <View
                className={`px-1.5 py-0.5 rounded-md ${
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
        <View className="bg-surface-muted/40 border border-border/70 px-2.5 py-1 rounded-lg flex-row items-center gap-1.5">
          <Ionicons name="business-outline" size={12} color="#7A6A61" />
          <Text className="font-semibold text-[10px] text-muted">
            {post.projectName}
          </Text>
        </View>

        <View className="flex-row items-center gap-4">
          <Pressable
            onPress={() => onUpvote(post.id)}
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
          <View className="flex-row items-center gap-1.5">
            <Ionicons name="chatbubble-outline" size={14} color="#A49389" />
            <Text className="font-semibold text-xs text-muted">
              {post.commentsCount}
            </Text>
          </View>
        </View>
      </View>
    </View>
  )
}

/* ─── Create Post Modal ─── */
function CreatePostModal({
  state,
}: {
  state: ReturnType<typeof useCommunityState>
}): React.ReactElement {
  return (
    <Modal visible={state.showCreateModal} animationType="slide" transparent>
      <View className="flex-1 justify-end bg-black/40">
        <View className="bg-white rounded-t-3xl max-h-[85%] p-6 gap-5 shadow-lg">
          <View className="flex-row items-center justify-between border-b border-border/60 pb-3">
            <Text className="font-display font-bold text-base text-fg">
              Đăng bài viết mới
            </Text>
            <TouchableOpacity onPress={() => state.setShowCreateModal(false)}>
              <Ionicons name="close" size={24} color="#7A6A61" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} className="gap-4">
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

            <View className="gap-1.5">
              <Text className="font-semibold text-[10px] text-muted uppercase tracking-wider">
                Tên dự án / Chung cư
              </Text>
              <TextInput
                value={state.projectName}
                onChangeText={state.setProjectName}
                placeholder="Ví dụ: Vinhomes Central Park"
                className="border border-border rounded-xl px-4 py-2.5 text-xs text-fg bg-surface"
              />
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
      </View>
    </Modal>
  )
}
