import { useState, useCallback, useMemo } from 'react'
import { Alert } from 'react-native'

export interface CommunityPost {
  id: string
  authorName: string
  authorRole: 'tenant' | 'landlord' | 'staff'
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
  {
    id: 'post-own-1',
    authorName: 'Nguyễn Thạch (Bạn)',
    authorRole: 'tenant',
    authorAvatar:
      'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80',
    title: 'Phí gửi xe ô tô tại Vinhomes Central Park bao nhiêu?',
    content:
      'Khách thuê hỏi phí gửi ô tô hầm là bao nhiêu/tháng? Có ai biết bảng giá mới nhất không ạ?',
    projectName: 'Vinhomes Central Park',
    topic: 'qa',
    upvotes: 11,
    hasUpvoted: false,
    commentsCount: 7,
    images: [],
    status: 'approved',
    createdAt: '3 ngày trước',
    isOwn: true,
  },
]

const SEED_PENDING: CommunityPost[] = [
  {
    id: 'post-pending-1',
    authorName: 'Nguyễn Thạch (Bạn)',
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
  },
]

export function useCommunityState() {
  const [posts, setPosts] = useState<CommunityPost[]>([
    ...SEED_PENDING,
    ...SEED_POSTS,
  ])
  const [topicFilter, setTopicFilter] = useState<
    'all' | 'qa' | 'review' | 'roommate'
  >('all')
  const [isStaffDemo, setIsStaffDemo] = useState(false)
  const [showMyPosts, setShowMyPosts] = useState(false)

  // Form states
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [topic, setTopic] = useState<'qa' | 'review' | 'roommate'>('qa')
  const [projectName, setProjectName] = useState('Vinhomes Central Park')
  const [images, setImages] = useState<string[]>([])

  const approvedPosts = useMemo(() => {
    let filtered = posts.filter(p => p.status === 'approved')
    if (showMyPosts) filtered = filtered.filter(p => p.isOwn)
    if (topicFilter !== 'all')
      filtered = filtered.filter(p => p.topic === topicFilter)
    return filtered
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

  const handleSubmitPost = useCallback((): void => {
    if (!title.trim() || !content.trim()) {
      Alert.alert('Thông báo', 'Vui lòng nhập đầy đủ tiêu đề và nội dung.')
      return
    }

    const newPost: CommunityPost = {
      id: `post-${Date.now()}`,
      authorName: 'Nguyễn Thạch (Bạn)',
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
    setShowCreateModal(false)
    setTitle('')
    setContent('')
    setImages([])
    Alert.alert(
      'Gửi bài thành công',
      'Bài viết đang chờ kiểm duyệt từ đội ngũ hệ thống.'
    )
  }, [title, content, topic, projectName, images])

  const handleApprove = useCallback((id: string): void => {
    setPosts(prev =>
      prev.map(p => (p.id === id ? { ...p, status: 'approved' as const } : p))
    )
    Alert.alert('Thành công', 'Đã phê duyệt bài viết!')
  }, [])

  const handleReject = useCallback((id: string): void => {
    setPosts(prev =>
      prev.map(p => (p.id === id ? { ...p, status: 'rejected' as const } : p))
    )
    Alert.alert('Thông báo', 'Đã từ chối bài viết.')
  }, [])

  const handleUpvote = useCallback((id: string): void => {
    setPosts(prev =>
      prev.map(p => {
        if (p.id !== id) return p
        return p.hasUpvoted
          ? { ...p, upvotes: p.upvotes - 1, hasUpvoted: false }
          : { ...p, upvotes: p.upvotes + 1, hasUpvoted: true }
      })
    )
  }, [])

  return {
    approvedPosts,
    pendingPosts,
    topicFilter,
    setTopicFilter,
    isStaffDemo,
    setIsStaffDemo,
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
    images,
    handlePickImage,
    handleRemoveImage,
    handleSubmitPost,
    handleApprove,
    handleReject,
    handleUpvote,
  }
}
