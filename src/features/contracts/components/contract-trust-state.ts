import type {
  MobileContractView,
  MobileContractStatus,
  MobileSmartCaStatus,
  MobileContractDeposit,
} from '../api/contracts-api'
import {
  getDepositEscrowStage,
  type DepositEscrowStage,
} from '@/features/payments/components/deposit-action-state'

export interface MobileSmartCaStatusPresentation {
  label: string
  guidance: string
  retryable: boolean
  icon: 'time-outline' | 'checkmark-circle-outline' | 'close-circle-outline'
}

export interface MobileContractGatePresentation {
  label: string
  guidance: string
  icon: 'time-outline' | 'checkmark-circle-outline' | 'shield-checkmark-outline'
}

export interface MobileDepositEscrowPresentation {
  stage: DepositEscrowStage
  label: string
  guidance: string
  icon:
    | 'lock-closed-outline'
    | 'time-outline'
    | 'checkmark-circle-outline'
    | 'arrow-undo-outline'
}

const ESCROW_PRESENTATION: Record<
  DepositEscrowStage,
  Omit<MobileDepositEscrowPresentation, 'stage'>
> = {
  held: {
    label: 'Đang ký quỹ',
    guidance:
      'Tiền cọc đang được giữ an toàn tại Ví Mộc, chưa thuộc về chủ nhà. Tiền chỉ chuyển cho chủ nhà sau khi bàn giao nhà; nếu giao dịch không thành, tiền được hoàn lại cho khách thuê.',
    icon: 'lock-closed-outline',
  },
  releasing: {
    label: 'Đang chuyển cho chủ nhà',
    guidance:
      'Đã bàn giao nhà, tiền cọc đang được chuyển cho chủ nhà. Hệ thống sẽ tự thử lại nếu có sự cố.',
    icon: 'time-outline',
  },
  released: {
    label: 'Đã chuyển cho chủ nhà',
    guidance: 'Tiền cọc đã được chuyển cho chủ nhà sau khi bàn giao nhà.',
    icon: 'checkmark-circle-outline',
  },
  refunding: {
    label: 'Đang hoàn cho khách thuê',
    guidance:
      'Giao dịch không tiếp tục, tiền cọc đang được hoàn lại cho khách thuê.',
    icon: 'time-outline',
  },
  refunded: {
    label: 'Đã hoàn cho khách thuê',
    guidance: 'Tiền cọc đã được hoàn lại cho khách thuê.',
    icon: 'arrow-undo-outline',
  },
}

/** Null for legacy deposits paid directly (no escrow) or not yet funded. */
export function getMobileDepositEscrowPresentation(
  deposit: Pick<MobileContractDeposit, 'status' | 'escrow'> | null | undefined
): MobileDepositEscrowPresentation | null {
  if (!deposit) return null
  const stage = getDepositEscrowStage(deposit.status, deposit.escrow)
  return stage ? { stage, ...ESCROW_PRESENTATION[stage] } : null
}

export function getMobileContractGatePresentation(
  status: MobileContractStatus,
  policy: MobileContractView['contract']['executionPolicy']
): MobileContractGatePresentation {
  if (status === 'active' || policy.activationReady) {
    return {
      label: 'Hợp đồng đang có hiệu lực',
      guidance: 'Đã đủ khoản cọc bắt buộc và hai chữ ký SmartCA hợp lệ.',
      icon: 'checkmark-circle-outline',
    }
  }

  if (status === 'fully-signed-pending-deposit') {
    return {
      label: 'Đã ký đủ, đang chờ xác nhận cọc',
      guidance:
        policy.nextAction ??
        'Xác nhận khoản cọc bắt buộc để kích hoạt hợp đồng; chưa có bằng chứng Fabric confirmed.',
      icon: 'time-outline',
    }
  }

  return {
    label:
      policy.strategy === 'DEPOSIT_FIRST'
        ? 'Đang chờ cọc trước khi ký'
        : 'Đang chờ hoàn tất chữ ký và cọc',
    guidance:
      policy.nextAction ??
      (policy.strategy === 'DEPOSIT_FIRST'
        ? 'Xác nhận khoản cọc trước, sau đó hai bên ký SmartCA.'
        : 'Hai bên có thể ký SmartCA trước; hợp đồng chỉ có hiệu lực sau khi cọc được xác nhận.'),
    icon: 'shield-checkmark-outline',
  }
}

export function getMobileSmartCaStatusPresentation(
  status: MobileSmartCaStatus
): MobileSmartCaStatusPresentation {
  switch (status) {
    case 'signed':
      return {
        label: 'Đã ký SmartCA',
        guidance: 'Đã nhận bằng chứng chứng thư cho digest đang khóa.',
        retryable: false,
        icon: 'checkmark-circle-outline',
      }
    case 'rejected':
      return {
        label: 'SmartCA bị từ chối',
        guidance:
          'Mở lại giao dịch ký mới. Hệ thống không chuyển sang OTP để gắn nhãn SmartCA.',
        retryable: true,
        icon: 'close-circle-outline',
      }
    case 'expired':
      return {
        label: 'Phiên SmartCA đã hết hạn',
        guidance: 'Tạo lại phiên trên cùng canonical PDF đang khóa.',
        retryable: true,
        icon: 'time-outline',
      }
    case 'pending-user-confirmation':
    case 'pending':
      return {
        label: 'Đang chờ xác nhận SmartCA',
        guidance:
          'Xác nhận giao dịch trong portal SmartCA rồi bấm kiểm tra lại.',
        retryable: false,
        icon: 'time-outline',
      }
    case 'cancelled':
      return {
        label: 'Phiên SmartCA đã hủy',
        guidance: 'Tạo phiên ký mới sau khi kiểm tra lại chứng thư.',
        retryable: true,
        icon: 'close-circle-outline',
      }
    default:
      return {
        label: 'Trạng thái SmartCA chưa xác định',
        guidance: 'Kiểm tra lại trạng thái phiên ký trước khi tiếp tục.',
        retryable: false,
        icon: 'time-outline',
      }
  }
}

export function canMobileSignerStartSigning(
  view: MobileContractView,
  signerRole: 'tenant' | 'landlord'
): boolean {
  const party = view.parties[signerRole]
  return Boolean(
    view.access?.canSign &&
    view.actions.signingEligibility.eligible &&
    !party.hasSigned
  )
}
