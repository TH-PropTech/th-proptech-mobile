import { useEffect, useState } from 'react'
import { ActivityIndicator, Text } from 'react-native'
import { themeColors } from '@/shared/config/theme'
import {
  getListingQualityScoreMobile,
  type MobileQualityScore,
} from '../api/listing-quality-api'
import { QualityScoreCard } from './QualityScoreCard'

export function ListingQualitySection({
  apartmentId,
  enabled,
}: {
  apartmentId: string
  enabled: boolean
}): React.ReactElement | null {
  const [result, setResult] = useState<MobileQualityScore | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!enabled) return
    let active = true
    setLoading(true)
    setError(false)
    void getListingQualityScoreMobile(apartmentId)
      .then(data => {
        if (active) setResult(data)
      })
      .catch(() => {
        if (active) setError(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [apartmentId, enabled])

  if (!enabled) return null
  if (loading) return <ActivityIndicator color={themeColors.primary} />
  if (error || !result) {
    return (
      <Text className="text-xs text-danger">
        Không tải được chất lượng tin.
      </Text>
    )
  }
  return <QualityScoreCard result={result} />
}
