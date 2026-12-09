import type { MobileContractView } from '../api/contracts-api'
import type { TechnicalRow } from './contract-technical-details'
import { ledgerStatusLabel } from './ledger-evidence-state'

function shortDigest(hash: string): string {
  if (hash.length <= 24) return hash
  return `${hash.slice(0, 12)}…${hash.slice(-12)}`
}

/** Mọi mã/id/mã xác thực thô của màn hợp đồng; chỉ được hiển thị trong "Thông tin chi tiết". */
export function buildContractTechnicalRows(
  view: MobileContractView
): TechnicalRow[] {
  const rows: TechnicalRow[] = [
    { label: 'Mã hợp đồng', value: view.contract.code },
  ]
  const artifact = view.document.canonicalArtifact
  if (artifact) {
    rows.push(
      { label: 'Mã bản PDF', value: artifact.artifactId },
      {
        label: 'Mã xác thực nội dung',
        value: shortDigest(artifact.artifactHash),
      }
    )
  }
  for (const party of [view.parties.tenant, view.parties.landlord]) {
    if (!party.hasSigned) continue
    const who = party.role === 'tenant' ? 'khách thuê' : 'chủ nhà'
    if (party.providerTransactionId) {
      rows.push({
        label: `Mã giao dịch ký (${who})`,
        value: party.providerTransactionId,
      })
    }
    if (party.certificateSerial) {
      rows.push({
        label: `Số chứng thư (${who})`,
        value: party.certificateSerial,
      })
    }
  }
  rows.push({
    label: 'Trạng thái ghi nhận',
    value: ledgerStatusLabel(view.ledger.status),
  })
  if (view.ledger.txHash) {
    rows.push({ label: 'Mã giao dịch lưu vết', value: view.ledger.txHash })
  }
  return rows
}
