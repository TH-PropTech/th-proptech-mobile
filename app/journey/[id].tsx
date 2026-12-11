import React, { useEffect } from 'react'
import { useLocalSearchParams } from 'expo-router'
import { useApp } from '@/hooks/use-app'
import { JourneyDetailScreen } from '@/screens/journey/journey-detail-screen'

export default function JourneyDetailRoute(): React.ReactElement {
  const { id, role } = useLocalSearchParams<{ id?: string; role?: string }>()
  const { setRole } = useApp()

  // Link từ thông báo mang theo vai cần xem; setRole tự bỏ qua vai tài khoản không có.
  useEffect(() => {
    if (role === 'landlord' || role === 'tenant') setRole(role)
  }, [role, setRole])

  return (
    <JourneyDetailScreen
      itemId={typeof id === 'string' ? decodeURIComponent(id) : ''}
    />
  )
}
