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

const SEED_POSTS: CommunityPost[] = [
  {
    id: 'post-1',
    authorName: 'Nguyễn Văn Hải',
    authorRole: 'tenant',
    authorAvatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
    title: 'Hỏi về phí quản lý Vinhomes Central Park?',
    content:
      'Mọi người cho mình hỏi phí dịch vụ/quản lý hiện tại ở Landmark 3 là bao nhiêu một m2? Ban quản lý có nhiệt tình sửa chữa thiết bị hỏng hóc không?',
    projectName: 'Vinhomes Central Park',
    topic: 'qa',
    upvotes: 12,
    hasUpvoted: false,
    commentsCount: 4,
    images: [],
    status: 'approved',
    createdAt: '2 giờ trước',
    isOwn: false,
  },
  {
    id: 'post-2',
    authorName: 'Lê Minh Thuận',
    authorRole: 'landlord',
    authorAvatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    title: 'Review thực tế Masteri Thảo Điền sau 2 năm cho thuê',
    content:
      'Chất lượng xây dựng khá ổn, cách âm tốt. Phí quản lý hơi cao nhưng dịch vụ vệ sinh và bảo an rất chuyên nghiệp.',
    projectName: 'Masteri Thảo Điền',
    topic: 'review',
    upvotes: 24,
    hasUpvoted: false,
    commentsCount: 6,
    images: [
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=300&auto=format&fit=crop&q=80',
    ],
    status: 'approved',
    createdAt: '1 ngày trước',
    isOwn: false,
  },
  {
    id: 'post-3',
    authorName: 'Trần Thị Thảo',
    authorRole: 'tenant',
    authorAvatar:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
    title: 'Tìm bạn nữ ở ghép chung phòng Landmark Plus',
    content:
      'Mình đang thuê căn 2PN Landmark Plus, cần tìm 1 bạn nữ ở ghép. Ưu tiên sinh viên hoặc người đi làm sạch sẽ.',
    projectName: 'Vinhomes Central Park',
    topic: 'roommate',
    upvotes: 8,
    hasUpvoted: false,
    commentsCount: 2,
    images: [],
    status: 'approved',
    createdAt: '2 ngày trước',
    isOwn: false,
  },
]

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
  const [posts, setPosts] = useState<CommunityPost[]>(SEED_POSTS)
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
  const userName = user?.fullName || 'Thành viên TH'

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
      console.warn(
        'Failed to fetch posts in mobile, falling back to mock state:',
        error
      )
      const initialOwnPost: CommunityPost = {
        id: 'post-pending-1',
        authorName: userName + ' (Bạn)',
        authorRole: 'tenant',
        authorAvatar:
          'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80',
        title: 'Giá điện nước ở The Sun Avenue tính thế nào?',
        content:
          'Mình mới ký hợp đồng thuê ở The Sun Avenue Q2. Giá điện nước BQL tính theo giá nhà nước hay riêng ạ?',
        projectName: 'The Sun Avenue',
        topic: 'qa',
        upvotes: 0,
        hasUpvoted: false,
        commentsCount: 0,
        images: [],
        status: 'pending',
        createdAt: 'Vừa xong',
        isOwn: true,
      }
      setPosts([initialOwnPost, ...SEED_POSTS])
    }
  }, [topicFilter, authenticated, userId, userName, mapPost])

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
    if (images.length >= 5) {
      Alert.alert('Giới hạn', 'Bạn chỉ có thể tải lên tối đa 5 hình ảnh.')
      return
    }
    const isExceeding = Math.random() < 0.3
    if (isExceeding) {
      Alert.alert(
        'Không thể tải ảnh',
        'Dung lượng ảnh vượt quá 5MB. Vui lòng chọn ảnh khác.'
      )
      return
    }
    const mockImages = [
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=350&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=350&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=350&auto=format&fit=crop&q=80',
    ]
    const idx = Math.floor(Math.random() * mockImages.length)
    const picked = mockImages[idx]
    if (picked) {
      setImages(prev => [...prev, picked])
    }
  }, [images])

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
      console.warn(
        'Failed to submit post in mobile API, fallback to local state:',
        error
      )
      const newPost: CommunityPost = {
        id: `post-${Date.now()}`,
        authorName: userName + ' (Bạn)',
        authorRole: 'tenant',
        authorAvatar:
          'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80',
        title,
        content,
        projectName,
        topic,
        upvotes: 0,
        hasUpvoted: false,
        commentsCount: 0,
        images,
        status: 'pending',
        createdAt: 'Vừa xong',
        isOwn: true,
      }

      setPosts(prev => [newPost, ...prev])
      Alert.alert(
        'Gửi bài thành công',
        'Bài viết đang chờ kiểm duyệt từ đội ngũ hệ thống (Fallback).'
      )
    }

    setShowCreateModal(false)
    setTitle('')
    setContent('')
    setImages([])
  }, [title, content, topic, projectName, images, userName, mapPost])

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
        console.warn('API Upvote in mobile failed, fallback to local:', error)
        setPosts(prev =>
          prev.map(p => {
            if (p.id !== id) return p
            return p.hasUpvoted
              ? { ...p, upvotes: p.upvotes - 1, hasUpvoted: false }
              : { ...p, upvotes: p.upvotes + 1, hasUpvoted: true }
          })
        )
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
      console.warn('API Delete post in mobile failed, fallback:', error)
      setPosts(prev => prev.filter(p => p.id !== postId))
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
  }
}
