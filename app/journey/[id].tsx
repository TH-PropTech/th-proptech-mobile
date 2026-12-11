import React from 'react'
import { useLocalSearchParams } from 'expo-router'
import type { AppRole } from '@/domain/role'
import { JourneyDetailScreen } from '@/screens/journey/journey-detail-screen'

export default function JourneyDetailRoute(): React.ReactElement {
  const { id, role } = useLocalSearchParams<{ id?: string; role?: string }>()
  const initialRole: AppRole | undefined =
    role === 'landlord' || role === 'tenant' ? role : undefined

  return (
    <JourneyDetailScreen
      itemId={typeof id === 'string' ? decodeURIComponent(id) : ''}
      initialRole={initialRole}
    />
  )
}
