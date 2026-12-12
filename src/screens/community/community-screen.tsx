import React from 'react'
import {
  ScrollView,
  Text,
  View,
  Pressable,
  TouchableOpacity,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { AppHeader } from '@/shared/ui/app-header'
import { useApp } from '@/hooks/use-app'
import { usePullRefresh } from '@/hooks/use-pull-refresh'
import { useCommunityState } from './use-community-state'
import { PostCardMobile } from './post-card-mobile'
import { CreatePostModal } from './create-post-modal'
import { Skeleton } from '@/shared/ui/skeleton'
import { getFeedState } from './feed-state'

export function CommunityScreen(): React.ReactElement {
  const state = useCommunityState()
  const feedState = getFeedState({
    isLoading: state.isLoading,
    loadError: state.loadError,
    postCount: state.approvedPosts.length,
  })
  const { authenticated } = useApp()
  const refreshControl = usePullRefresh(state.reloadPosts)
  const [activeTab, setActiveTab] = React.useState<'public' | 'my-posts'>(
    'public'
  )

  React.useEffect(() => {
    if (state.showMyPosts) {
      setActiveTab('my-posts')
    } else if (activeTab === 'my-posts') {
      setActiveTab('public')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.showMyPosts])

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

        {authenticated && (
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
        )}
      </View>

      {/* Topic Filter Tabs & Create Post Button */}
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
        {authenticated && (
          <TouchableOpacity
            onPress={() => state.setShowCreateModal(true)}
            className="bg-primary h-8 w-8 rounded-full items-center justify-center shadow-sm"
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        contentContainerStyle={{ paddingBottom: 112 }}
        className="flex-1 bg-transparent"
      >
        <View className="px-4 py-5 gap-4">
          {/* Feed Content */}
          {feedState === 'loading' ? (
            <View
              accessibilityRole="progressbar"
              accessibilityLabel="Đang tải thảo luận"
              className="gap-4"
            >
              {[0, 1, 2].map(key => (
                <View
                  key={key}
                  className="bg-white border border-border rounded-2xl p-4 gap-3"
                >
                  <Skeleton className="h-9 w-2/5" />
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-4 w-3/5" />
                </View>
              ))}
            </View>
          ) : feedState === 'error' ? (
            <View className="bg-white border border-border border-dashed rounded-2xl p-8 items-center gap-3">
              <Text className="font-body text-xs text-muted">
                {state.loadError}
              </Text>
              <Pressable
                onPress={() => void state.reloadPosts()}
                className="bg-primary px-4 py-2 rounded-xl"
              >
                <Text className="font-semibold text-xs text-white">
                  Thử lại
                </Text>
              </Pressable>
            </View>
          ) : feedState === 'empty' ? (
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
                onCommentAdded={state.handleCommentAdded}
                onDeletePost={state.handleDeletePost}
                onCommentRemoved={state.handleCommentRemoved}
                currentUser={state.user}
                isAuthenticated={authenticated}
              />
            ))
          )}
        </View>
      </ScrollView>

      {/* Create Post Modal */}
      <CreatePostModal state={state} />
    </Screen>
  )
}
