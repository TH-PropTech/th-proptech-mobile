import { createElement } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  TerminationGround,
  TerminationRequest,
} from '../api/termination-api'
import { TerminationStatusCard } from './termination-status-card'

vi.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  Modal: 'Modal',
  Platform: {
    OS: 'ios',
    select: vi.fn((x: Record<string, string>) => x?.default ?? ''),
  },
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  Text: 'Text',
  TextInput: 'TextInput',
  View: 'View',
}))

vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('expo-file-system', () => ({
  File: vi.fn(() => ({ create: vi.fn(), write: vi.fn(), uri: 'file://mock' })),
  Paths: { cache: 'mock-cache' },
}))
vi.mock('expo-sharing', () => ({
  isAvailableAsync: vi.fn().mockResolvedValue(true),
  shareAsync: vi.fn().mockResolvedValue(undefined),
}))
vi.mock('../api/termination-api', () => ({
  downloadTerminationPdf: vi.fn().mockResolvedValue(new Blob()),
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const sampleGrounds: TerminationGround[] = [
  {
    code: 'LNO_172_3_A',
    citation: 'Điểm a khoản 3 Điều 172 Luật Nhà ở 2023',
    description: 'Chủ nhà không sửa chữa nhà ở khi có hư hỏng nặng',
  },
]

const agreementRequest: TerminationRequest = {
  _id: 'r-agree',
  contractId: 'c1',
  mode: 'agreement',
  initiatorRole: 'tenant',
  initiatorId: 'u-tenant',
  counterpartyId: 'u-landlord',
  groundCode: 'MUTUAL',
  reason: 'Chuyển chỗ ở mới',
  attachments: [],
  effectiveDate: '2026-12-01',
  noticeDaysApplied: null,
  status: 'pending-counterparty',
  deliveredAt: null,
  response: null,
  documentHash: 'h1',
  createdAt: '2026-11-08',
  updatedAt: '2026-11-08',
}

const unilateralRequest: TerminationRequest = {
  _id: 'r-unilateral',
  contractId: 'c1',
  mode: 'unilateral',
  initiatorRole: 'tenant',
  initiatorId: 'u-tenant',
  counterpartyId: 'u-landlord',
  groundCode: 'LNO_172_3_A',
  reason: 'Hư hỏng không sửa',
  attachments: [],
  effectiveDate: '2026-12-08',
  noticeDaysApplied: 30,
  status: 'delivered',
  deliveredAt: '2026-11-08T00:00:00.000Z',
  response: null,
  documentHash: 'h2',
  createdAt: '2026-11-08',
  updatedAt: '2026-11-08',
}

function getTextContent(node: ReactTestInstance): string {
  if (typeof node.props.children === 'string') return node.props.children
  if (typeof node.props.children === 'number')
    return String(node.props.children)
  if (Array.isArray(node.props.children)) {
    return node.props.children
      .map((c: unknown) => {
        if (typeof c === 'string' || typeof c === 'number') return String(c)
        if (c && typeof c === 'object' && 'props' in c)
          return getTextContent(c as ReactTestInstance)
        return ''
      })
      .join('')
  }
  return ''
}

function findByText(
  root: ReactTestInstance,
  text: string
): ReactTestInstance | undefined {
  return root.findAll(node => {
    if (String(node.type) !== 'Text') return false
    return getTextContent(node).includes(text)
  })[0]
}

function findByLabel(
  root: ReactTestInstance,
  label: string
): ReactTestInstance | undefined {
  return root.findAll(node => node.props.accessibilityLabel === label)[0]
}

describe('TerminationStatusCard', () => {
  let onAccept: (requestId: string) => Promise<boolean>
  let onReject: (requestId: string, note: string) => Promise<boolean>
  let onCancel: (requestId: string) => Promise<boolean>
  let onAcknowledge: (requestId: string) => Promise<boolean>
  let onObject: (requestId: string, note: string) => Promise<boolean>
  let onDownloadPdf: (contractId: string, requestId: string) => Promise<void>

  beforeEach(() => {
    onAccept = vi.fn().mockResolvedValue(true) as never
    onReject = vi.fn().mockResolvedValue(true) as never
    onCancel = vi.fn().mockResolvedValue(true) as never
    onAcknowledge = vi.fn().mockResolvedValue(true) as never
    onObject = vi.fn().mockResolvedValue(true) as never
    onDownloadPdf = vi.fn().mockResolvedValue(undefined) as never
  })

  it('renders agreement request and allows counterparty to accept or reject with note', async () => {
    let renderer!: ReactTestRenderer
    await act(async () => {
      renderer = create(
        createElement(TerminationStatusCard, {
          contractId: 'c1',
          request: agreementRequest,
          grounds: sampleGrounds,
          currentUserId: 'u-landlord',
          userRole: 'landlord',
          onAccept,
          onReject,
          onCancel,
          onDownloadPdf,
        })
      )
    })

    expect(findByText(renderer.root, 'Thỏa thuận chấm dứt')).toBeDefined()
    expect(findByText(renderer.root, 'Chờ bên còn lại phản hồi')).toBeDefined()
    expect(findByText(renderer.root, 'Chuyển chỗ ở mới')).toBeDefined()

    // Counterparty sees Đồng ý and Từ chối
    const acceptBtn = findByLabel(renderer.root, 'Đồng ý chấm dứt')
    expect(acceptBtn).toBeDefined()
    await act(async () => {
      acceptBtn?.props.onPress()
    })
    expect(onAccept).toHaveBeenCalledWith('r-agree')

    // Reject flow
    const rejectBtn = findByLabel(renderer.root, 'Từ chối chấm dứt')
    expect(rejectBtn).toBeDefined()
    await act(async () => {
      rejectBtn?.props.onPress()
    })

    // Inline note input appears
    const noteInput = renderer.root.findAll(
      node => String(node.type) === 'TextInput'
    )[0]
    expect(noteInput).toBeDefined()
    await act(async () => {
      noteInput?.props.onChangeText('Chưa đồng ý vì chưa hết hạn.')
    })

    const confirmReject = findByLabel(renderer.root, 'Gửi phản hồi')
    await act(async () => {
      confirmReject?.props.onPress()
    })
    expect(onReject).toHaveBeenCalledWith(
      'r-agree',
      'Chưa đồng ý vì chưa hết hạn.'
    )
  })

  it('allows initiator to cancel agreement request', async () => {
    let renderer!: ReactTestRenderer
    await act(async () => {
      renderer = create(
        createElement(TerminationStatusCard, {
          contractId: 'c1',
          request: agreementRequest,
          grounds: sampleGrounds,
          currentUserId: 'u-tenant',
          userRole: 'tenant',
          onCancel,
        })
      )
    })

    const cancelBtn = findByLabel(renderer.root, 'Thu hồi đề nghị chấm dứt')
    expect(cancelBtn).toBeDefined()
    await act(async () => {
      cancelBtn?.props.onPress()
    })
    expect(onCancel).toHaveBeenCalledWith('r-agree')
  })

  describe('withdrawing a unilateral notice', () => {
    const renderCard = async (
      request: TerminationRequest,
      currentUserId: string,
      userRole: 'tenant' | 'landlord'
    ): Promise<ReactTestRenderer> => {
      let renderer!: ReactTestRenderer
      await act(async () => {
        renderer = create(
          createElement(TerminationStatusCard, {
            contractId: 'c1',
            request,
            grounds: sampleGrounds,
            currentUserId,
            userRole,
            onCancel,
          })
        )
      })
      return renderer
    }

    it('lets the sender withdraw a notice nobody has answered', async () => {
      const renderer = await renderCard(unilateralRequest, 'u-tenant', 'tenant')

      const withdrawBtn = findByLabel(
        renderer.root,
        'Thu hồi thông báo chấm dứt'
      )
      expect(withdrawBtn).toBeDefined()
      await act(async () => {
        withdrawBtn?.props.onPress()
      })
      expect(onCancel).toHaveBeenCalledWith('r-unilateral')
    })

    it('hides the withdraw button once the receiver has responded', async () => {
      const answered = {
        ...unilateralRequest,
        response: { kind: 'acknowledged', at: '2026-11-09T00:00:00.000Z' },
      } as TerminationRequest
      const renderer = await renderCard(answered, 'u-tenant', 'tenant')

      expect(
        findByLabel(renderer.root, 'Thu hồi thông báo chấm dứt')
      ).toBeUndefined()
    })

    it('does not show the withdraw button to the receiving party', async () => {
      const renderer = await renderCard(
        unilateralRequest,
        'u-landlord',
        'landlord'
      )

      expect(
        findByLabel(renderer.root, 'Thu hồi thông báo chấm dứt')
      ).toBeUndefined()
    })
  })

  it('renders unilateral request and allows counterparty to acknowledge or object', async () => {
    let renderer!: ReactTestRenderer
    await act(async () => {
      renderer = create(
        createElement(TerminationStatusCard, {
          contractId: 'c1',
          request: unilateralRequest,
          grounds: sampleGrounds,
          currentUserId: 'u-landlord',
          userRole: 'landlord',
          onAcknowledge,
          onObject,
          onDownloadPdf,
        })
      )
    })

    expect(
      findByText(renderer.root, 'Thông báo đơn phương chấm dứt')
    ).toBeDefined()
    expect(
      findByText(renderer.root, 'Điểm a khoản 3 Điều 172 Luật Nhà ở 2023')
    ).toBeDefined()
    expect(findByText(renderer.root, 'Hư hỏng không sửa')).toBeDefined()

    // Counterparty can click Đã nhận
    const ackBtn = findByLabel(renderer.root, 'Đã nhận thông báo')
    expect(ackBtn).toBeDefined()
    await act(async () => {
      ackBtn?.props.onPress()
    })
    expect(onAcknowledge).toHaveBeenCalledWith('r-unilateral')

    // Or Phản đối
    const objBtn = findByLabel(renderer.root, 'Phản đối thông báo')
    expect(objBtn).toBeDefined()
    await act(async () => {
      objBtn?.props.onPress()
    })

    const noteInput = renderer.root.findAll(
      node => String(node.type) === 'TextInput'
    )[0]
    await act(async () => {
      noteInput?.props.onChangeText('Tôi đã sửa nhà vào tuần trước.')
    })
    const confirmObj = findByLabel(renderer.root, 'Gửi phản hồi')
    await act(async () => {
      confirmObj?.props.onPress()
    })
    expect(onObject).toHaveBeenCalledWith(
      'r-unilateral',
      'Tôi đã sửa nhà vào tuần trước.'
    )
  })

  it('triggers PDF download', async () => {
    let renderer!: ReactTestRenderer
    await act(async () => {
      renderer = create(
        createElement(TerminationStatusCard, {
          contractId: 'c1',
          request: unilateralRequest,
          grounds: sampleGrounds,
          onDownloadPdf,
        })
      )
    })

    const downloadBtn = findByLabel(renderer.root, 'Tải văn bản chấm dứt PDF')
    expect(downloadBtn).toBeDefined()
    await act(async () => {
      downloadBtn?.props.onPress()
    })
    expect(onDownloadPdf).toHaveBeenCalledWith('c1', 'r-unilateral')
  })

  it('anti-leak test: card does not render UPPER_SNAKE codes', async () => {
    let renderer!: ReactTestRenderer
    await act(async () => {
      renderer = create(
        createElement(TerminationStatusCard, {
          contractId: 'c1',
          request: unilateralRequest,
          grounds: sampleGrounds,
          currentUserId: 'u-landlord',
          userRole: 'landlord',
        })
      )
    })

    const upperSnakeRegex = /[A-Z]{3,}(_[A-Z0-9]+){2,}/
    const allTexts = renderer.root.findAll(node => String(node.type) === 'Text')
    for (const textNode of allTexts) {
      const content = getTextContent(textNode)
      expect(content).not.toMatch(upperSnakeRegex)
    }
  })
})
