/* eslint-disable no-console */
import { useState, useCallback, useMemo, useEffect } from 'react'
import { Alert } from 'react-native'
import { useApp } from '@/hooks/use-app'
import { apiClient } from '@/shared/api/api-client'

export interface CommunityPost {
  id: string
  authorName: string
  authorRole: 'tenant' | 'landlord' | 'staff' | 'admin'
  authorAvatar: string
  title: string
  content: string
  projectName: string
  topic: 'qa' | 'review' | 'roommate'
  upvotes: number
  hasUpvoted: boolean
  commentsCount: number
  images: string[]
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
  isOwn: boolean
}

interface BackendPostResponse {
  _id?: string
  id?: string
  authorId?: string
  authorName: string
  authorRole?: 'tenant' | 'landlord' | 'staff' | 'admin'
  authorAvatar?: string
  title: string
  content: string
  projectName: string
  topic: 'qa' | 'review' | 'roommate'
  upvotes?: string[] | number
  hasUpvoted?: boolean
  commentsCount?: number
  images?: string[]
  status?: 'pending' | 'approved' | 'rejected'
  createdAt?: string
}

function formatTimeAgo(dateStr: string): string {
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

// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
export function useCommunityState() {
  const { user, authenticated } = useApp()
  const [posts, setPosts] = useState<CommunityPost[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [topicFilter, setTopicFilter] = useState<
    'all' | 'qa' | 'review' | 'roommate'
  >('all')
  const [showMyPosts, setShowMyPosts] = useState(false)

  // Form states
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [topic, setTopic] = useState<'qa' | 'review' | 'roommate'>('qa')
  const [projectName, setProjectName] = useState('Vinhomes Central Park')
  const [images, setImages] = useState<string[]>([])
  const [availableProjects, setAvailableProjects] = useState<string[]>([])

  useEffect(() => {
    let active = true
    apiClient
      .get<{ name: string }[]>('/projects')
      .then(data => {
        if (active && data && Array.isArray(data)) {
          const names = data.map(p => p.name).filter(Boolean)
          if (names.length > 0) {
            setAvailableProjects(names)
          }
        }
      })
      .catch(err => {
        console.warn('Failed to fetch projects in mobile community:', err)
      })
    return (): void => {
      active = false
    }
  }, [])

  const userId = user?.id || ''

  const mapPost = useCallback(
    (p: BackendPostResponse): CommunityPost => {
      const authorRoleVal = p.authorRole || 'tenant'
      return {
        id: p._id || p.id || '',
        authorName: p.authorName,
        authorRole: authorRoleVal === 'admin' ? 'staff' : authorRoleVal,
        authorAvatar:
          p.authorAvatar ||
          'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80',
        title: p.title,
        content: p.content,
        projectName: p.projectName,
        topic: p.topic,
        upvotes: Array.isArray(p.upvotes) ? p.upvotes.length : p.upvotes || 0,
        hasUpvoted: Array.isArray(p.upvotes)
          ? p.upvotes.includes(userId)
          : !!p.hasUpvoted,
        commentsCount: p.commentsCount || 0,
        images: p.images || [],
        status: p.status || 'approved',
        createdAt: p.createdAt ? formatTimeAgo(p.createdAt) : 'Vừa xong',
        isOwn: p.authorId === userId,
      }
    },
    [userId]
  )

  const loadPosts = useCallback(async () => {
    setIsLoading(true)
    setLoadError(null)
    try {
      const path =
        topicFilter === 'all'
          ? '/community/posts'
          : `/community/posts?topic=${topicFilter}`
      const fetched: BackendPostResponse[] = await apiClient.get(path)
      let mapped = fetched.map(mapPost)

      if (authenticated && userId) {
        try {
          const own: BackendPostResponse[] = await apiClient.get(
            '/community/posts/my'
          )
          const mappedOwn = own.map(mapPost)
          mapped = [
            ...mappedOwn.filter(p => p.status !== 'approved'),
            ...mapped.filter(p => !mappedOwn.some(x => x.id === p.id)),
          ]
        } catch (e) {
          console.warn('Failed to fetch own posts in mobile:', e)
        }
      }

      setPosts(mapped)
    } catch (error) {
      console.warn('Failed to fetch posts in mobile:', error)
      setPosts([])
      setLoadError('Không thể tải bài viết. Vui lòng thử lại.')
    } finally {
      setIsLoading(false)
    }
  }, [topicFilter, authenticated, userId, mapPost])

  useEffect(() => {
    loadPosts()
  }, [loadPosts])

  const approvedPosts = useMemo(() => {
    if (showMyPosts) {
      let filtered = posts.filter(p => p.isOwn)
      if (topicFilter !== 'all')
        filtered = filtered.filter(p => p.topic === topicFilter)
      return filtered
    } else {
      let filtered = posts.filter(p => p.status === 'approved')
      if (topicFilter !== 'all')
        filtered = filtered.filter(p => p.topic === topicFilter)
      return filtered
    }
  }, [posts, topicFilter, showMyPosts])

  const pendingPosts = useMemo(
    () => posts.filter(p => p.status === 'pending'),
    [posts]
  )

  const myTotalCount = useMemo(() => posts.filter(p => p.isOwn).length, [posts])
  const myPendingCount = useMemo(
    () => posts.filter(p => p.isOwn && p.status === 'pending').length,
    [posts]
  )
  const myApprovedCount = useMemo(
    () => posts.filter(p => p.isOwn && p.status === 'approved').length,
    [posts]
  )

  const handlePickImage = useCallback((): void => {
    Alert.alert(
      'Chưa hỗ trợ',
      'Đính kèm ảnh cho bài viết cộng đồng chưa khả dụng vì hệ thống chưa có API tải ảnh cho bài viết.'
    )
  }, [])

  const handleRemoveImage = useCallback((index: number): void => {
    setImages(prev => prev.filter((_, i) => i !== index))
  }, [])

  const handleSubmitPost = useCallback(async (): Promise<void> => {
    if (!title.trim() || !content.trim()) {
      Alert.alert('Thông báo', 'Vui lòng nhập đầy đủ tiêu đề và nội dung.')
      return
    }

    try {
      const payload = {
        title,
        content,
        projectName,
        topic,
        images,
        tags: [],
      }
      const created = await apiClient.post<BackendPostResponse>(
        '/community/posts',
        payload
      )
      const mapped = mapPost(created)
      setPosts(prev => [mapped, ...prev])
      Alert.alert(
        'Gửi bài thành công',
        'Bài viết đang chờ kiểm duyệt từ đội ngũ hệ thống.'
      )
    } catch (error) {
      console.warn('Failed to submit post in mobile API:', error)
      Alert.alert(
        'Gửi bài thất bại',
        'Không thể gửi bài viết. Vui lòng thử lại.'
      )
      return
    }

    setShowCreateModal(false)
    setTitle('')
    setContent('')
    setImages([])
  }, [title, content, topic, projectName, images, mapPost])

  const handleUpvote = useCallback(
    async (id: string): Promise<void> => {
      try {
        const updated = await apiClient.patch<BackendPostResponse>(
          `/community/posts/${id}/upvote`,
          {}
        )
        const mapped = mapPost(updated)
        setPosts(prev => prev.map(p => (p.id === id ? mapped : p)))
      } catch (error) {
        console.warn('API Upvote in mobile failed:', error)
        Alert.alert('Lỗi', 'Không thể bình chọn lúc này. Vui lòng thử lại.')
      }
    },
    [mapPost]
  )

  const handleCommentAdded = useCallback((postId: string) => {
    setPosts(prev =>
      prev.map(p =>
        p.id === postId
          ? { ...p, commentsCount: (p.commentsCount || 0) + 1 }
          : p
      )
    )
  }, [])

  const handleDeletePost = useCallback(async (postId: string) => {
    try {
      await apiClient.delete(`/community/posts/${postId}`)
      setPosts(prev => prev.filter(p => p.id !== postId))
    } catch (error) {
      console.warn('API Delete post in mobile failed:', error)
      Alert.alert('Lỗi', 'Không thể xóa bài viết. Vui lòng thử lại.')
    }
  }, [])

  const handleCommentRemoved = useCallback((postId: string) => {
    setPosts(prev =>
      prev.map(p =>
        p.id === postId
          ? { ...p, commentsCount: Math.max(0, (p.commentsCount || 0) - 1) }
          : p
      )
    )
  }, [])

  return {
    approvedPosts,
    pendingPosts,
    topicFilter,
    setTopicFilter,
    showMyPosts,
    setShowMyPosts,
    myTotalCount,
    myPendingCount,
    myApprovedCount,
    showCreateModal,
    setShowCreateModal,
    title,
    setTitle,
    content,
    setContent,
    topic,
    setTopic,
    projectName,
    setProjectName,
    availableProjects,
    images,
    handlePickImage,
    handleRemoveImage,
    handleSubmitPost,
    handleUpvote,
    handleCommentAdded,
    handleDeletePost,
    handleCommentRemoved,
    user,
    loadError,
    isLoading,
    reloadPosts: loadPosts,
  }
}
