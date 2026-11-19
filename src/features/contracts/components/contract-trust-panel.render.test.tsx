import { createElement } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { MobileContractView } from '../api/contracts-api'
import { getMobileContractView } from '../api/contracts-api'
import { MobileContractTrustPanel } from './contract-trust-panel'
import { SigningMethodsSheet } from './signing-methods-sheet'

vi.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  Pressable: 'Pressable',
  Text: 'Text',
  View: 'View',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('@/shared/config/theme', () => ({ themeColors: { muted: '#000' } }))
vi.mock('./ContractPdfButtons', () => ({ ContractPdfButtons: 'PdfButtons' }))
vi.mock('./signing-methods-sheet', () => ({ SigningMethodsSheet: 'Sheet' }))
vi.mock('./SmartCaVideoGuide', () => ({ SmartCaVideoGuide: 'VideoGuide' }))
vi.mock('./KycRequiredSheet', () => ({ KycRequiredSheet: 'KycSheet' }))
vi.mock('../api/contracts-api', () => ({ getMobileContractView: vi.fn() }))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const BANNED =
  /canonical|artifact|SHA-256|participant|Policy|Revision|OTP\/eKYC|VN_INDIVIDUAL|[A-Z]{3,}(_[A-Z0-9]+){2,}|HD-APP/i

const view = {
  contract: {
    id: 'c1',
    code: 'HD-APP-6ae16b99be21052ded0073a7',
    status: 'active',
    executionPolicy: {
      policyId: 'p',
      version: 1,
      strategy: 'SIGN_FIRST',
      depositConfirmed: true,
      activationReady: true,
      nextAction: null,
    },
  },
  document: {
    mode: 'locked',
    revision: 1,
    canonicalArtifact: {
      artifactId: '6ae16c45be21052ded0073c0',
      revision: 1,
      templateKey: 'VN_INDIVIDUAL_RESIDENTIAL_LEASE',
      templateVersion: 3,
      artifactHash: 'd'.repeat(64),
      contentType: 'application/pdf',
    },
  },
  parties: {
    tenant: { id: 't', name: 'A', role: 'tenant', hasSigned: false },
    landlord: {
      id: 'l',
      name: 'B',
      role: 'landlord',
      hasSigned: true,
      providerTransactionId: 'TX-1',
      certificateSerial: 'SERIAL-9',
    },
  },
  actions: {
    canDownloadArtifact: true,
    signingEligibility: { eligible: false, reasonCode: null, message: null },
  },
  ledger: { networkMode: 'simulation', status: 'confirmed', txHash: null },
} as unknown as MobileContractView

function textOf(node: ReactTestInstance | string): string {
  if (typeof node === 'string') return node
  return node.children.map(c => textOf(c)).join(' ')
}

async function render(): Promise<ReactTestRenderer> {
  let renderer: ReactTestRenderer | undefined
  await act(async () => {
    renderer = create(
      createElement(MobileContractTrustPanel, {
        contractId: 'c1',
        signerRole: 'tenant',
      })
    )
  })
  if (!renderer) throw new Error('render failed')
  return renderer
}

describe('MobileContractTrustPanel copy', () => {
  beforeEach(() => {
    vi.mocked(getMobileContractView).mockResolvedValue(view)
  })

  it('keeps banned technical terms and raw ids out of the main content', async () => {
    const r = await render()
    const text = textOf(r.root)
    expect(text).toContain('Bản PDF hợp đồng')
    expect(text).toContain('Chi tiết kỹ thuật')
    expect(text).not.toMatch(BANNED)
  })

  it('reveals raw codes only after expanding "Chi tiết kỹ thuật"', async () => {
    const r = await render()
    const toggle = r.root.findAll(
      n =>
        String(n.type) === 'Pressable' &&
        textOf(n).includes('Chi tiết kỹ thuật')
    )[0]
    expect(toggle).toBeDefined()
    await act(async () => {
      toggle?.props.onPress()
    })
    const text = textOf(r.root)
    expect(text).toContain('HD-APP-6ae16b99be21052ded0073a7')
    expect(text).toContain('VN_INDIVIDUAL_RESIDENTIAL_LEASE@3')
    expect(text).toContain('TX-1')
  })

  it('tells the screen around it when a signature is recorded', async () => {
    const onSigned = vi.fn()
    let renderer: ReactTestRenderer | undefined
    await act(async () => {
      renderer = create(
        createElement(MobileContractTrustPanel, {
          contractId: 'c1',
          signerRole: 'tenant',
          onSigned,
        })
      )
    })
    if (!renderer) throw new Error('render failed')

    await act(async () => {
      renderer?.root.findByType(SigningMethodsSheet).props.onSigned()
    })

    expect(onSigned).toHaveBeenCalledTimes(1)
  })

  it('shows the error state without banned terms', async () => {
    vi.mocked(getMobileContractView).mockRejectedValue(new Error('boom'))
    const r = await render()
    expect(textOf(r.root)).toContain('Không tải được hợp đồng')
    expect(textOf(r.root)).not.toMatch(BANNED)
  })

  it('shows a loading state before data arrives', async () => {
    vi.mocked(getMobileContractView).mockReturnValue(new Promise(() => {}))
    const r = await render()
    expect(textOf(r.root)).toContain('Đang tải bản hợp đồng đã khóa')
  })
})
