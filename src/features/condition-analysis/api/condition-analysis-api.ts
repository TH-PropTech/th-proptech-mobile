import { apiClient } from '@/shared/api/api-client'

export interface MobileConditionImage {
  uri: string
  name: string
  type: string
}

export interface MobileConditionFinding {
  label: string
  status: 'detected' | 'uncertain' | 'not_detected'
  confidence: number
  description: string
  boundingBox: {
    x: number
    y: number
    width: number
    height: number
  } | null
}

export interface MobileConditionAnalysis {
  _id: string
  apartmentId: string
  findings: MobileConditionFinding[]
  overallCondition: 'good' | 'attention_needed' | 'uncertain'
  checklist: string[]
  createdAt: string
}

export async function analyzeConditionImageMobile(
  apartmentId: string,
  image: MobileConditionImage
): Promise<MobileConditionAnalysis> {
  const form = new FormData()
  form.append('apartmentId', apartmentId)
  form.append('image', {
    uri: image.uri,
    name: image.name,
    type: image.type,
  } as unknown as Blob)
  return apiClient.post<MobileConditionAnalysis>('/condition-analyses', form, {
    timeoutMs: 60000,
  })
}
