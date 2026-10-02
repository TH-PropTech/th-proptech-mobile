export function resolveContractHandoffId(
  contractId: string | null | undefined
): string | null {
  const normalized = contractId?.trim()
  return normalized ? normalized : null
}
