import React, { useEffect } from 'react'
import { useLocalSearchParams } from 'expo-router'
import { useApp } from '@/hooks/use-app'
import { ApplicationDetailScreen } from '@/screens/journey/application-detail-screen'

export default function ApplicationDetailRoute(): React.ReactElement {
  const { id, role } = useLocalSearchParams<{ id?: string; role?: string }>()
  const { setRole } = useApp()

  useEffect(() => {
    if (role === 'landlord' || role === 'tenant') setRole(role)
  }, [role, setRole])

  return (
    <ApplicationDetailScreen
      applicationId={typeof id === 'string' ? decodeURIComponent(id) : ''}
    />
  )
}
