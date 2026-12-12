import { createElement } from 'react'
import { act, create } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useSmartCaV2Signing } from './use-smartca-v2-signing'
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const { getCertificates, submitSign } = vi.hoisted(() => ({
  getCertificates: vi.fn(),
  submitSign: vi.fn(),
}))

vi.mock('../api/contracts-api', () => ({
  cancelMobileSmartCaSigningSession: vi.fn(),
  getMobileSmartCaCertificates: getCertificates,
  pollMobileSmartCaSigningSession: vi.fn(),
  submitMobileSmartCaV2Sign: submitSign,
}))

function mount(enabled: boolean): {
  current: () => ReturnType<typeof useSmartCaV2Signing>
} {
  let latest: ReturnType<typeof useSmartCaV2Signing> | undefined
  function Harness(): null {
    latest = useSmartCaV2Signing('contract-1', undefined, enabled)
    return null
  }
  act(() => {
    create(createElement(Harness))
  })
  return {
    current: () => {
      if (!latest) throw new Error('hook not mounted')
      return latest
    },
  }
}

const signed = { id: 's1', status: 'signed' }

describe('useSmartCaV2Signing certificates', () => {
  beforeEach(() => vi.clearAllMocks())

  it('does not load certificates until the sheet is open', async () => {
    mount(false)
    await act(async () => Promise.resolve())
    expect(getCertificates).not.toHaveBeenCalled()
  })

  it('picks the only certificate automatically and sends its serial', async () => {
    getCertificates.mockResolvedValue({
      certificates: [{ serialNumber: 'AAA' }],
    })
    submitSign.mockResolvedValue(signed)
    const hook = mount(true)
    await act(async () => Promise.resolve())
    expect(hook.current().needsCertificateChoice).toBe(false)

    act(() => {
      hook.current().setPassword('pw')
      hook.current().setOtp('123456')
    })
    await act(async () => hook.current().submit())

    expect(submitSign).toHaveBeenCalledWith(
      'contract-1',
      expect.objectContaining({ certificateSerial: 'AAA' })
    )
  })

  it('blocks signing until one of several certificates is chosen', async () => {
    getCertificates.mockResolvedValue({
      certificates: [{ serialNumber: 'AAA' }, { serialNumber: 'BBB' }],
    })
    submitSign.mockResolvedValue(signed)
    const hook = mount(true)
    await act(async () => Promise.resolve())
    act(() => {
      hook.current().setPassword('pw')
      hook.current().setOtp('123456')
    })
    expect(hook.current().needsCertificateChoice).toBe(true)

    await act(async () => hook.current().submit())
    expect(submitSign).not.toHaveBeenCalled()

    act(() => hook.current().setCertificateSerial('BBB'))
    act(() => {
      hook.current().setPassword('pw')
      hook.current().setOtp('123456')
    })
    await act(async () => hook.current().submit())
    expect(submitSign).toHaveBeenCalledWith(
      'contract-1',
      expect.objectContaining({ certificateSerial: 'BBB' })
    )
  })

  it('explains and reloads when the server still asks for a choice', async () => {
    getCertificates.mockRejectedValueOnce(new Error('offline'))
    submitSign.mockRejectedValue(
      new Error('SMARTCA_CERTIFICATE_SELECTION_REQUIRED')
    )
    const hook = mount(true)
    await act(async () => Promise.resolve())
    expect(hook.current().certificates).toBeNull()
    getCertificates.mockResolvedValue({
      certificates: [{ serialNumber: 'AAA' }, { serialNumber: 'BBB' }],
    })

    act(() => {
      hook.current().setPassword('pw')
      hook.current().setOtp('123456')
    })
    await act(async () => hook.current().submit())

    expect(hook.current().error).toContain('nhiều chứng thư số')
    expect(hook.current().needsCertificateChoice).toBe(true)
  })

  it('preselects the integrated certificate and blocks an ordinary choice', async () => {
    getCertificates.mockResolvedValue({
      certificates: [
        { serialNumber: 'ORD', serviceType: 'SMARTCA' },
        { serialNumber: 'INT', serviceType: 'ESEAL' },
      ],
    })
    submitSign.mockResolvedValue(signed)
    const hook = mount(true)
    await act(async () => Promise.resolve())
    expect(hook.current().certificateSerial).toBe('INT')
    expect(hook.current().certificateProblem).toBeNull()

    act(() => hook.current().setCertificateSerial('ORD'))
    act(() => {
      hook.current().setPassword('pw')
      hook.current().setOtp('123456')
    })
    expect(hook.current().certificateProblem).toContain(
      'chứng thư chữ ký số tổ chức'
    )
    await act(async () => hook.current().submit())
    expect(submitSign).not.toHaveBeenCalled()
  })
})
