import { apiClient } from '@/shared/api/api-client'

export type MobileLegalSourceKind = 'procedure' | 'legal_text'

export interface MobileDossierItem {
  title: string
  detail: string
  isPropTechExport?: boolean
}

export interface MobileExecutionStep {
  step: number
  title: string
  detail: string
}

export interface MobileLegalGround {
  title: string
  article: string
  url?: string
}

export interface MobileLegalSource {
  key: string
  kind: MobileLegalSourceKind
  code: string
  title: string
  subtitle: string
  agency: string
  duration: string
  fee: string
  externalUrl: string
  description: string
  dossierItems: MobileDossierItem[]
  steps: MobileExecutionStep[]
  legalGrounds: MobileLegalGround[]
  notes: string[]
}

export type MobileChecklistItemId =
  | 'locked-contract-copy'
  | 'signing-evidence'
  | 'notarization-or-authentication'

export type MobileChecklistItemStatus =
  | 'available'
  | 'required-before-submission'
  | 'evidence-present'

export interface MobilePublicServiceChecklist {
  purpose: 'temporary-residence' | 'permanent-residence'
  officialSourceUrl: string
  disclaimer: string
  items: {
    id: MobileChecklistItemId
    status: MobileChecklistItemStatus
    required: boolean
  }[]
}

export async function getMobileContractLegalSources(): Promise<
  MobileLegalSource[]
> {
  return apiClient.get<MobileLegalSource[]>('/legal-sources?panel=contract')
}

export async function getMobilePublicServiceChecklist(
  contractId: string
): Promise<MobilePublicServiceChecklist> {
  return apiClient.get<MobilePublicServiceChecklist>(
    `/contracts/${encodeURIComponent(contractId)}/public-service-checklist?purpose=temporary-residence`
  )
}
