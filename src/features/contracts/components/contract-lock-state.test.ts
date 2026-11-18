import { describe, expect, it } from 'vitest'
import { getLockCardState, shouldShowLockCard } from './contract-lock-state'

type View = Parameters<typeof getLockCardState>[0]

const view = (
  actions: Partial<View['actions']>,
  document: Partial<View['document']> = {}
): View =>
  ({
    actions: { canDownloadArtifact: false, ...actions },
    document: { lockedHash: null, canonicalArtifact: null, ...document },
  }) as View

describe('getLockCardState', () => {
  it('lets the landlord lock a draft', () => {
    const state = getLockCardState(view({ canLockContent: true }))
    expect(state.canLock).toBe(true)
    expect(state.ready).toBe(false)
    expect(state.description).toContain('kiểm tra nội dung')
  })

  it('lets the landlord render the pdf after the content is locked', () => {
    const state = getLockCardState(
      view({ canLockArtifact: true }, { lockedHash: 'h' })
    )
    expect(state.canLock).toBe(true)
    expect(state.description).toContain('Nội dung đã khóa')
  })

  it('tells the tenant to wait while the landlord has not locked', () => {
    const state = getLockCardState(view({}))
    expect(state.canLock).toBe(false)
    expect(state.statusText).toContain('Đang chờ Chủ nhà')
  })

  it('reports ready once the canonical pdf exists', () => {
    const state = getLockCardState(
      view({}, { lockedHash: 'h', canonicalArtifact: {} as never })
    )
    expect(state.ready).toBe(true)
    expect(state.statusText).toContain('sẵn sàng ký kết')
  })
})

describe('shouldShowLockCard', () => {
  const withStatus = (status: string, base: ReturnType<typeof view>) =>
    ({ ...base, contract: { status } }) as Parameters<
      typeof shouldShowLockCard
    >[0]

  it('shows while the contract is still before signing and not ready', () => {
    expect(shouldShowLockCard(withStatus('draft', view({})))).toBe(true)
  })

  it('hides once the pdf is ready and nothing is left to lock', () => {
    const ready = view({}, { lockedHash: 'h', canonicalArtifact: {} as never })
    expect(shouldShowLockCard(withStatus('awaiting-signature', ready))).toBe(
      false
    )
  })

  it('hides for contracts that already ended or are active', () => {
    expect(shouldShowLockCard(withStatus('cancelled', view({})))).toBe(false)
    expect(shouldShowLockCard(withStatus('active', view({})))).toBe(false)
  })
})
