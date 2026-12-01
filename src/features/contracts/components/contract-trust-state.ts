import type {
  MobileContractView,
  MobileContractStatus,
  MobileSmartCaStatus,
} from '../api/contracts-api'

export interface MobileSmartCaStatusPresentation {
  label: string
  guidance: string
  retryable: boolean
  icon: 'time-outline' | 'checkmark-circle-outline' | 'close-circle-outline'
}

export interface MobileContractGatePresentation {
  label: string
  guidance: string
  icon:
    | 'time-outline'
    | 'checkmark-circle-outline'
    | 'shield-checkmark-outline'
    | 'close-circle-outline'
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

  if (status === 'cancelled') {
    return {
      label: 'Hợp đồng đã hủy',
      guidance:
        'Hợp đồng không còn hiệu lực, hai bên không cần ký hay đặt cọc nữa.',
      icon: 'close-circle-outline',
    }
  }

  if (status === 'fully-signed-pending-deposit') {
    return {
      label: 'Đã ký đủ, đang chờ xác nhận cọc',
      guidance:
        policy.nextAction ??
        'Xác nhận khoản cọc bắt buộc để kích hoạt hợp đồng; chưa có bằng chứng lưu vết.',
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
        guidance: 'Đã nhận bằng chứng chữ ký cho nội dung hợp đồng đang khóa.',
        retryable: false,
        icon: 'checkmark-circle-outline',
      }
    case 'rejected':
      return {
        label: 'SmartCA bị từ chối',
        guidance: 'Mở lại giao dịch ký mới.',
        retryable: true,
        icon: 'close-circle-outline',
      }
    case 'expired':
      return {
        label: 'Phiên SmartCA đã hết hạn',
        guidance: 'Tạo lại phiên ký trên cùng bản PDF hợp đồng đang khóa.',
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
