import { createElement } from 'react'
import { act, create } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getMyKyc } from '@/screens/profile/api/kyc-api'
import { useSyncKycStatus } from './use-sync-kyc-status'

const updateUser = vi.hoisted(() => vi.fn())

vi.mock('@/hooks/use-app', () => ({ useApp: () => ({ updateUser }) }))
vi.mock('@/screens/profile/api/kyc-api', () => ({ getMyKyc: vi.fn() }))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function mountSync(): () => Promise<void> {
  let sync: (() => Promise<void>) | undefined
  function Harness(): null {
    sync = useSyncKycStatus()
    return null
  }
  act(() => {
    create(createElement(Harness))
  })
  if (!sync) throw new Error('hook not mounted')
  return sync
}

describe('useSyncKycStatus', () => {
  beforeEach(() => vi.clearAllMocks())

  it.each([
    ['verified', 'verified'],
    ['pending', 'pending'],
    ['rejected', 'not-started'],
  ] as const)('maps a %s record to %s', async (status, expected) => {
    vi.mocked(getMyKyc).mockResolvedValue({ status } as never)

    const sync = mountSync()
    await act(async () => sync())

    expect(updateUser).toHaveBeenCalledWith({ kycStatus: expected })
  })

  it('leaves the profile alone when there is no record', async () => {
    vi.mocked(getMyKyc).mockResolvedValue(null)

    const sync = mountSync()
    await act(async () => sync())

    expect(updateUser).not.toHaveBeenCalled()
  })
})
