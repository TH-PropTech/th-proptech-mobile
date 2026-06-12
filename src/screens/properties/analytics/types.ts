import type { PropertyDetail } from '@/domain/types'

export interface ExplainData {
  title: string
  description: string
  formula?: string
  visualExample?: string
  steps?: string[]
}

export interface AnalyticsSectionProps {
  property: PropertyDetail
  onExplain: (data: ExplainData) => void
}
