import { useState, useMemo } from 'react'
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import Svg, {
  Rect,
  Path,
  Circle,
  Line,
  Text as SvgText,
} from 'react-native-svg'
import { Screen } from '@/shared/ui/screen'
import { Button } from '@/shared/ui/button'
import { useApp } from '@/hooks/use-app'
import { Badge } from '@/shared/ui/badge'

import { LandlordKpis } from './landlord-kpis'
import { LandlordAlerts } from './landlord-alerts'
import { LandlordTenantInfo } from './landlord-tenant-info'
import { LandlordContractSummary } from './landlord-contract-summary'
import { LandlordAppointments } from './landlord-appointments'
import { LandlordEscrow } from './landlord-escrow'
import { LandlordProfit } from './landlord-profit'
import { LandlordReviews } from './landlord-reviews'

interface Property {
  id: string
  name: string
  status: 'Đang thuê' | 'Đang chờ cọc' | 'Trống'
  code: string
  price: number
}

interface BlockchainLog {
  id: string
  event: string
  timestamp: string
  hash: string
  status: 'verified' | 'pending'
}

interface RentalBill {
  id: string
  title: string
  dueDate: string
  amount: number
  status: 'paid' | 'unpaid'
  txHash?: string
}

interface MaintenanceTicket {
  id: string
  title: string
  description: string
  status: 'pending' | 'processing' | 'completed'
  createdAt: string
  cost?: number
}

export function ProfileScreen(): React.ReactElement {
  const { signOut } = useApp()
  const [role, setRole] = useState<'tenant' | 'landlord'>('tenant')
  const [activeTab, setActiveTab] = useState<
    'progress' | 'bills' | 'maintenance' | 'blockchain' | 'security'
  >('progress')
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null)

  // Wallet Connection states
  const [walletConnected, setWalletConnected] = useState(false)
  const [walletAddress, setWalletAddress] = useState('')

  const [usdtBalance, setUsdtBalance] = useState(1000)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [escrowBalance, setEscrowBalance] = useState(0)

  // Property Selector states
  const [activePropertyId, setActivePropertyId] = useState('prop-1')
  const [showPropertyModal, setShowPropertyModal] = useState(false)

  const properties: Property[] = useMemo(
    () => [
      {
        id: 'prop-1',
        name: 'Vinhomes Central Park - Căn hộ #102',
        status: 'Đang thuê',
        code: 'CTR-2026-0048',
        price: 18000000,
      },
      {
        id: 'prop-2',
        name: 'Masteri Thảo Điền - Studio #204',
        status: 'Đang chờ cọc',
        code: 'CTR-2026-0112',
        price: 12000000,
      },
      {
        id: 'prop-3',
        name: 'Sunrise City - Căn hộ #403',
        status: 'Trống',
        code: 'CTR-2026-0250',
        price: 15000000,
      },
    ],
    []
  )

  // Modals visibility states
  const [showContractModal, setShowContractModal] = useState(false)
  const [contractViewOnly, setContractViewOnly] = useState(false)
  const [showHandoverArchiveModal, setShowHandoverArchiveModal] =
    useState(false)
  const [showHandoverModal, setShowHandoverModal] = useState(false)

  // KYC States (Sync with global KYC page or local demo)
  const [isKycVerified, setIsKycVerified] = useState(false)
  const [cccdUploaded, setCccdUploaded] = useState(false)

  // Journey States
  const [depositPaid, setDepositPaid] = useState(false)
  const [contractSigned, setContractSigned] = useState(false)
  const [firstMonthPaid, setFirstMonthPaid] = useState(false)
  const [handoverSigned, setHandoverSigned] = useState(false)
  const [leaseTerminated, setLeaseTerminated] = useState(false)

  const [handoverChecks, setHandoverChecks] = useState({
    livingRoom: 'good',
    bedroom: 'good',
    kitchen: 'good',
    bathroom: 'good',
  })

  // Maintenance States
  const [maintenanceTickets, setMaintenanceTickets] = useState<
    MaintenanceTicket[]
  >([
    {
      id: 'TCK-001',
      title: 'Hỏng vòi nước nhà tắm',
      description: 'Vòi hoa sen bị rò rỉ nước liên tục gây lãng phí nước sạch.',
      status: 'completed',
      createdAt: '08/06/2026',
      cost: 250000,
    },
  ])
  const [newTicketTitle, setNewTicketTitle] = useState('')
  const [newTicketDesc, setNewTicketDesc] = useState('')

  // Blockchain Ledger Logs
  const [blockchainLogs, setBlockchainLogs] = useState<BlockchainLog[]>([
    {
      id: 'LOG-001',
      event: 'LEASE_DEPLOYED',
      timestamp: '10/06/2026 16:15',
      hash: '498abf10927e3d09a25b18920138d89f2c1e8aa2206b7d19c009d12d4109b8aef',
      status: 'verified',
    },
  ])

  // Bills List
  const [bills, setBills] = useState<RentalBill[]>([
    {
      id: 'BILL-DEP-001',
      title: 'Tiền đặt cọc giữ chỗ căn hộ',
      dueDate: '15/06/2026',
      amount: 18000000,
      status: 'unpaid',
    },
    {
      id: 'BILL-RENT-001',
      title: 'Tiền thuê nhà tháng 6/2026',
      dueDate: '05/07/2026',
      amount: 18000000,
      status: 'unpaid',
    },
  ])

  // Security Configuration states
  const [hasPasskey, setHasPasskey] = useState(false)
  const [activeSessions, setActiveSessions] = useState([
    {
      id: 's1',
      device: 'iPhone 15 Pro • Safari (Thiết bị này)',
      ip: '14.162.210.55',
      location: 'Bình Dương',
      lastActive: 'Đang hoạt động',
    },
    {
      id: 's2',
      device: 'Windows PC • Chrome',
      ip: '113.161.45.102',
      location: 'TP. Hồ Chí Minh',
      lastActive: '2 giờ trước',
    },
    {
      id: 's3',
      device: 'MacBook Pro • Chrome',
      ip: '27.79.155.8',
      location: 'TP. Hồ Chí Minh',
      lastActive: '3 ngày trước',
    },
  ])
  const [notifChannels, setNotifChannels] = useState({
    email: true,
    sms: true,
    telegram: false,
    zalo: true,
    push: true,
  })

  // Handlers
  const handleKycUpload = (): void => {
    setCccdUploaded(true)
    Alert.alert('Thành công', 'Đã tải lên ảnh chụp CCCD thành công.')
  }

  const handleVerifyKyc = (): void => {
    if (!cccdUploaded) {
      Alert.alert('Lỗi', 'Vui lòng tải lên ảnh CCCD trước.')
      return
    }
    setIsKycVerified(true)
    Alert.alert(
      'Thành công',
      'Danh tính (KYC) của bạn đã được xác minh thành công!'
    )
  }

  const handleConnectWallet = (): void => {
    if (walletConnected) {
      setWalletConnected(false)
      setWalletAddress('')
      setEscrowBalance(0)
      Alert.alert('Ngân hàng', 'Đã hủy liên kết tài khoản ngân hàng.')
    } else {
      setWalletConnected(true)
      setWalletAddress(
        role === 'tenant' ? 'MB Bank - 0901234567' : 'VietinBank - 0120930056'
      )
      setUsdtBalance(role === 'tenant' ? 50000000 : 150000000)
      if (depositPaid && !leaseTerminated) {
        setEscrowBalance(18000000)
      }
      Alert.alert(
        'Ngân hàng',
        'Liên kết tài khoản ngân hàng thành công qua PayOS!'
      )
    }
  }

  const handlePayDeposit = (): void => {
    setDepositPaid(true)
    setBills(prev =>
      prev.map(b =>
        b.id === 'BILL-DEP-001'
          ? {
              ...b,
              status: 'paid',
              txHash:
                '2d9a3b8e4f1a4e1272c41e8aa2206b7d27e3d09a25b18920138d89f2c1e8aa22',
            }
          : b
      )
    )
    if (walletConnected) {
      setEscrowBalance(18000000)
    }
    const newLog: BlockchainLog = {
      id: `LOG-${Date.now()}`,
      event: 'DEPOSIT_CONFIRMED',
      timestamp: 'Vừa xong',
      hash: '2d9a3b8e4f1a4e1272c41e8aa2206b7d27e3d09a25b18920138d89f2c1e8aa22',
      status: 'verified',
    }
    setBlockchainLogs(prev => [newLog, ...prev])
    Alert.alert(
      'Thành công',
      'Thanh toán tiền đặt cọc thành công! Tiền bảo chứng ký quỹ được chuyển và giữ an toàn tại ngân hàng Techcombank (giám sát bởi Fabric Ledger).'
    )
  }

  const handleOpenContractModal = (): void => {
    if (!isKycVerified) {
      Alert.alert(
        'Cảnh báo',
        'Vui lòng hoàn tất xác minh KYC để kích hoạt chứng chỉ Fabric CA trước khi ký!'
      )
      return
    }
    if (!walletConnected) {
      Alert.alert(
        'Cảnh báo',
        'Vui lòng liên kết tài khoản ngân hàng để thực hiện thanh toán & ký hợp đồng!'
      )
      return
    }
    setContractViewOnly(false)
    setShowContractModal(true)
  }

  const handleViewSignedContract = (): void => {
    setContractViewOnly(true)
    setShowContractModal(true)
  }

  const handleSignContract = (): void => {
    setContractSigned(true)
    const newLog: BlockchainLog = {
      id: `LOG-${Date.now()}`,
      event: role === 'tenant' ? 'TENANT_SIGNED' : 'LANDLORD_SIGNED',
      timestamp: 'Vừa xong',
      hash: '8f319a9213cd990112d430a0be1c99f109b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1',
      status: 'verified',
    }
    setBlockchainLogs(prev => [newLog, ...prev])
    Alert.alert(
      'Thành công',
      role === 'tenant'
        ? 'Ký hợp đồng số thành công bằng chứng chỉ Fabric!'
        : 'Ký duyệt hợp đồng thành công bằng chứng chỉ Fabric!'
    )
  }

  const handlePayRent = (): void => {
    setFirstMonthPaid(true)
    setBills(prev =>
      prev.map(b =>
        b.id === 'BILL-RENT-001'
          ? {
              ...b,
              status: 'paid',
              txHash:
                '3a2c91ba40fe93b8219c009d12d4109b7d8e9f0a1b2c3d4e5f6g7h8i9j0k1l2m',
            }
          : b
      )
    )
    const newLog: BlockchainLog = {
      id: `LOG-${Date.now()}`,
      event: 'RENT_PAID_CONFIRMED',
      timestamp: 'Vừa xong',
      hash: '3a2c91ba40fe93b8219c009d12d4109b7d8e9f0a1b2c3d4e5f6g7h8i9j0k1l2m',
      status: 'verified',
    }
    setBlockchainLogs(prev => [newLog, ...prev])
    Alert.alert(
      'Thành công',
      'Thanh toán tiền nhà tháng đầu tiên thành công! Mã số khóa phòng điện tử đã được kích hoạt.'
    )
  }

  const handleConfirmHandover = (): void => {
    setHandoverSigned(true)
    setShowHandoverModal(false)
    const newLog: BlockchainLog = {
      id: `LOG-${Date.now()}`,
      event: 'HANDOVER_SIGNED',
      timestamp: 'Vừa xong',
      hash: '5c9f9a9213cd990112d430a0be1c99f1a2098bcfd8e9f0a1b2c3d4e5f6g7h8i',
      status: 'verified',
    }
    setBlockchainLogs(prev => [newLog, ...prev])
    Alert.alert(
      'Thành công',
      role === 'tenant'
        ? 'Ký biên bản nhận bàn giao thành công với chứng chỉ Fabric!'
        : 'Xác nhận bàn giao căn hộ thành công với chứng chỉ Fabric!'
    )
  }

  const handleNewMaintenanceTicket = (): void => {
    if (!newTicketTitle.trim() || !newTicketDesc.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ tiêu đề và mô tả sự cố.')
      return
    }
    const newTicket: MaintenanceTicket = {
      id: `TCK-${Date.now()}`,
      title: newTicketTitle,
      description: newTicketDesc,
      status: 'pending',
      createdAt: 'Vừa xong',
    }
    setMaintenanceTickets(prev => [newTicket, ...prev])
    setNewTicketTitle('')
    setNewTicketDesc('')
    Alert.alert(
      'Thành công',
      'Đã gửi yêu cầu bảo trì sự cố thiết bị! Chủ nhà sẽ nhận được thông báo.'
    )
  }

  const handleApproveTicket = (id: string): void => {
    setMaintenanceTickets(prev =>
      prev.map(t =>
        t.id === id ? { ...t, status: 'processing', cost: t.cost || 350000 } : t
      )
    )
    const newLog: BlockchainLog = {
      id: `LOG-${Date.now()}`,
      event: 'MAINTENANCE_APPROVED_BY_LANDLORD',
      timestamp: 'Vừa xong',
      hash:
        Math.random().toString(16).substring(2, 10) +
        '27e3d09a25b18920138d89f2c1e8aa2206b7d8e9f0a1b2c3d4e5f6g7h8i9',
      status: 'verified',
    }
    setBlockchainLogs(prev => [newLog, ...prev])
    Alert.alert(
      'Thành công',
      'Đã phê duyệt yêu cầu bảo trì sửa chữa. Hệ thống đã liên hệ kỹ thuật viên.'
    )
  }

  const handleTerminateLease = (): void => {
    setLeaseTerminated(true)
    setEscrowBalance(0)
    const newLog: BlockchainLog = {
      id: `LOG-${Date.now()}`,
      event: 'LEASE_TERMINATED',
      timestamp: 'Vừa xong',
      hash: '9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b7c8d9e0f1a2b3c4d5e6f7a8',
      status: 'verified',
    }
    setBlockchainLogs(prev => [newLog, ...prev])
    Alert.alert(
      'Thành công',
      'Thanh lý hợp đồng và giải tỏa tiền ký quỹ đặt cọc hoàn tất qua mạng Fabric.'
    )
  }

  const handlePropertyChange = (propertyId: string): void => {
    setActivePropertyId(propertyId)
    setShowPropertyModal(false)
    const propName = properties.find(p => p.id === propertyId)?.name || ''

    if (propertyId === 'prop-1') {
      setDepositPaid(true)
      setContractSigned(true)
      setFirstMonthPaid(true)
      setHandoverSigned(true)
      setLeaseTerminated(false)
      setEscrowBalance(walletConnected ? 18000000 : 0)
    } else {
      setDepositPaid(false)
      setContractSigned(false)
      setFirstMonthPaid(false)
      setHandoverSigned(false)
      setLeaseTerminated(false)
      setEscrowBalance(0)
    }

    Alert.alert('Chuyển căn hộ', `Đã chuyển sang quản lý: ${propName}`)
  }

  const handleRoleChange = (newRole: 'tenant' | 'landlord'): void => {
    setRole(newRole)
    setWalletConnected(false)
    setWalletAddress('')
    setEscrowBalance(0)
    setActivePropertyId('prop-1')
    setActiveTab('progress')

    setIsKycVerified(false)
    setCccdUploaded(false)
    setDepositPaid(false)
    setContractSigned(false)
    setFirstMonthPaid(false)
    setHandoverSigned(false)
    setLeaseTerminated(false)

    Alert.alert(
      'Chuyển vai trò',
      `Đã chuyển sang vai trò: ${newRole === 'tenant' ? 'Khách thuê' : 'Chủ nhà'}`
    )
  }

  const handleSignOut = (): void => {
    Alert.alert(
      'Đăng xuất',
      'Bạn có chắc chắn muốn đăng xuất khỏi tài khoản?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Đồng ý',
          style: 'destructive',
          onPress: (): void => {
            signOut()
            router.replace('/(auth)/login')
          },
        },
      ]
    )
  }

  // Calculate progress percent
  const progressPercent = (): number => {
    if (leaseTerminated) return 100
    if (handoverSigned) return 100
    if (firstMonthPaid) return 80
    if (contractSigned) return 60
    if (depositPaid) return 40
    return 20
  }

  const activeProperty = (properties.find(p => p.id === activePropertyId) ||
    properties[0]) as Property

  return (
    <Screen scroll={false} padded={false}>
      {/* App Header */}
      <View className="px-5 pt-14 pb-2 flex-row justify-between items-center bg-surface border-b border-border">
        <Text className="font-display text-lg font-bold text-fg">Cá nhân</Text>

        {/* Compact Role Switcher */}
        <View className="bg-surface-muted border border-border p-0.5 rounded-full flex-row gap-0.5">
          <Pressable
            onPress={() => handleRoleChange('tenant')}
            className={`px-3 py-1.5 rounded-full ${role === 'tenant' ? 'bg-primary' : ''}`}
          >
            <Text
              className={`font-semibold text-[10px] ${role === 'tenant' ? 'text-white font-bold' : 'text-muted'}`}
            >
              Khách
            </Text>
          </Pressable>
          <Pressable
            onPress={() => handleRoleChange('landlord')}
            className={`px-3 py-1.5 rounded-full ${role === 'landlord' ? 'bg-primary' : ''}`}
          >
            <Text
              className={`font-semibold text-[10px] ${role === 'landlord' ? 'text-white font-bold' : 'text-muted'}`}
            >
              Chủ nhà
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 60 }}
        className="flex-1 bg-transparent"
      >
        {/* Profile Details Header Card */}
        <View className="bg-surface border-b border-border p-5 gap-4">
          <View className="flex-row items-center gap-4">
            <View className="h-16 w-16 items-center justify-center rounded-full bg-primary-soft border border-primary/10">
              <Text className="font-display font-bold text-xl text-primary">
                {role === 'tenant' ? 'NV' : 'LM'}
              </Text>
            </View>
            <View className="flex-1 gap-1">
              <View className="flex-row flex-wrap items-center gap-1.5">
                <Text className="font-display font-bold text-base text-fg">
                  {role === 'tenant' ? 'Nguyễn Văn A' : 'Lê Hoàng Minh'}
                </Text>
                {isKycVerified ? (
                  <View className="bg-success-soft px-1.5 py-0.5 rounded border border-success/15 flex-row items-center gap-0.5">
                    <Ionicons
                      name="shield-checkmark"
                      size={10}
                      color="#6B8E4E"
                    />
                    <Text className="text-[8px] font-bold text-success">
                      KYC ĐÃ XÁC MINH
                    </Text>
                  </View>
                ) : (
                  <View className="bg-warning-soft px-1.5 py-0.5 rounded border border-warning/15 flex-row items-center gap-0.5">
                    <Ionicons name="alert-circle" size={10} color="#D08770" />
                    <Text className="text-[8px] font-bold text-warning">
                      CHƯA XÁC MINH KYC
                    </Text>
                  </View>
                )}
              </View>
              <Text className="font-body text-xs text-muted">
                {role === 'tenant'
                  ? 'tenant@th-proptech.vn'
                  : 'landlord@th-proptech.vn'}
              </Text>
              {!isKycVerified && (
                <Text className="text-[9px] text-danger font-medium mt-0.5">
                  * Yêu cầu xác minh danh tính CCCD ngay ở phần Tiến trình.
                </Text>
              )}

              {/* Credit Score Indicator */}
              <View className="flex-row items-center gap-1 mt-0.5">
                <Ionicons name="trending-up" size={12} color="#C65A3A" />
                <Text className="font-semibold text-[10px] text-primary uppercase tracking-wider font-bold">
                  Credit: {role === 'tenant' ? '780 (Vàng)' : '820 (Kim Cương)'}
                </Text>
              </View>
            </View>
          </View>

          {/* Bank Link status */}
          <View className="flex-row items-center justify-between border-t border-border/60 pt-3">
            <Text className="font-body text-xs text-muted">
              Liên kết ngân hàng:
            </Text>
            {walletConnected ? (
              <View className="items-end max-w-[160px]">
                <Text className="font-semibold text-xs text-fg truncate">
                  {walletAddress}
                </Text>
                <Text className="text-[9px] text-muted mt-0.5">
                  Số dư: {usdtBalance.toLocaleString()} VND
                </Text>
              </View>
            ) : (
              <Text className="font-body text-xs text-muted">
                Chưa liên kết
              </Text>
            )}
            <Pressable
              onPress={handleConnectWallet}
              className="bg-primary-soft border border-primary/20 px-3 py-1.5 rounded-lg active:opacity-80"
            >
              <Text className="font-display font-bold text-[10px] text-primary">
                {walletConnected ? 'Hủy liên kết' : 'Liên kết PayOS'}
              </Text>
            </Pressable>
          </View>
          {isKycVerified && (
            <View className="flex-row items-center justify-between border-t border-border/30 pt-2 mt-1">
              <Text className="font-body text-[9px] text-success font-medium">
                Danh tính Fabric CA:
              </Text>
              <Text className="font-mono text-[9px] text-success font-bold">
                {role === 'tenant'
                  ? 'org1.tenant.nguyen_van_a'
                  : 'org1.landlord.le_hoang_minh'}{' '}
                (X.509)
              </Text>
            </View>
          )}
        </View>

        {/* Property Selector for Landlord */}
        {role === 'landlord' && (
          <View className="bg-white border-b border-border p-4 flex-row justify-between items-center gap-3">
            <View className="flex-1">
              <Text className="font-bold text-[10px] text-muted uppercase">
                Căn hộ đang quản lý
              </Text>
              <Text
                className="font-display font-bold text-xs text-fg mt-0.5"
                numberOfLines={1}
              >
                {activeProperty.name}
              </Text>
            </View>
            <Pressable
              onPress={() => setShowPropertyModal(true)}
              className="bg-surface border border-border px-3 py-1.5 rounded-xl flex-row items-center gap-1.5 active:bg-surface-muted"
            >
              <Text className="font-semibold text-xs text-fg">Chọn căn hộ</Text>
              <Ionicons name="chevron-down" size={14} color="#2B211E" />
            </Pressable>
          </View>
        )}

        {/* Tab Selection Navigation Bar */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="border-b border-border bg-surface px-4 py-2 flex-row"
        >
          <Pressable
            onPress={() => setActiveTab('progress')}
            className={`px-3.5 py-2 mr-3 border-b-2 ${
              activeTab === 'progress' ? 'border-primary' : 'border-transparent'
            }`}
          >
            <Text
              className={`font-semibold text-xs ${activeTab === 'progress' ? 'text-primary font-bold' : 'text-muted'}`}
            >
              Tiến trình
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setActiveTab('bills')}
            className={`px-3.5 py-2 mr-3 border-b-2 ${
              activeTab === 'bills' ? 'border-primary' : 'border-transparent'
            }`}
          >
            <Text
              className={`font-semibold text-xs ${activeTab === 'bills' ? 'text-primary font-bold' : 'text-muted'}`}
            >
              Hóa đơn
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setActiveTab('maintenance')}
            className={`px-3.5 py-2 mr-3 border-b-2 ${
              activeTab === 'maintenance'
                ? 'border-primary'
                : 'border-transparent'
            }`}
          >
            <Text
              className={`font-semibold text-xs ${activeTab === 'maintenance' ? 'text-primary font-bold' : 'text-muted'}`}
            >
              Bảo trì
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setActiveTab('blockchain')}
            className={`px-3.5 py-2 mr-3 border-b-2 ${
              activeTab === 'blockchain'
                ? 'border-primary'
                : 'border-transparent'
            }`}
          >
            <Text
              className={`font-semibold text-xs ${activeTab === 'blockchain' ? 'text-primary font-bold' : 'text-muted'}`}
            >
              Nhật ký giao dịch
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setActiveTab('security')}
            className={`px-3.5 py-2 mr-8 border-b-2 ${
              activeTab === 'security' ? 'border-primary' : 'border-transparent'
            }`}
          >
            <Text
              className={`font-semibold text-xs ${activeTab === 'security' ? 'text-primary font-bold' : 'text-muted'}`}
            >
              Bảo mật
            </Text>
          </Pressable>
        </ScrollView>

        {/* Render Tab Contents */}
        <View className="p-4 gap-4">
          {/* TAB 1: JOURNEY PROGRESS */}
          {activeTab === 'progress' && (
            <View className="gap-4">
              {/* KYC Upload Action Box (Must complete KYC first) */}
              {!isKycVerified && (
                <View className="bg-white border border-border rounded-2xl p-4 gap-3 text-left">
                  <View className="flex-row items-center gap-2 border-b border-border/50 pb-2">
                    <Ionicons
                      name="shield-checkmark"
                      size={16}
                      color="#C65A3A"
                    />
                    <Text className="font-display text-xs font-bold text-fg">
                      Yêu cầu xác minh danh tính (KYC)
                    </Text>
                  </View>
                  <Text className="text-[10px] text-muted leading-4">
                    Bạn cần chụp ảnh hai mặt Căn cước công dân (CCCD) để kích
                    hoạt ví thông minh và ký kết hợp đồng số.
                  </Text>
                  <View className="flex-row gap-3">
                    <Pressable
                      onPress={handleKycUpload}
                      className={`flex-1 border border-dashed rounded-xl p-3 items-center justify-center gap-1.5 ${
                        cccdUploaded
                          ? 'bg-success-soft/20 border-success/30'
                          : 'bg-surface-muted/20 border-border'
                      }`}
                    >
                      <Ionicons name="cloud-upload" size={18} color="#7A6A61" />
                      <Text className="text-[9px] font-bold text-fg">
                        {cccdUploaded
                          ? 'Đã tải lên mặt trước'
                          : 'Tải lên mặt trước'}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={handleKycUpload}
                      className={`flex-1 border border-dashed rounded-xl p-3 items-center justify-center gap-1.5 ${
                        cccdUploaded
                          ? 'bg-success-soft/20 border-success/30'
                          : 'bg-surface-muted/20 border-border'
                      }`}
                    >
                      <Ionicons name="cloud-upload" size={18} color="#7A6A61" />
                      <Text className="text-[9px] font-bold text-fg">
                        {cccdUploaded
                          ? 'Đã tải lên mặt sau'
                          : 'Tải lên mặt sau'}
                      </Text>
                    </Pressable>
                  </View>
                  <Pressable
                    onPress={handleVerifyKyc}
                    disabled={!cccdUploaded}
                    className={`rounded-xl py-2 items-center active:opacity-90 mt-1 ${
                      cccdUploaded
                        ? 'bg-primary'
                        : 'bg-surface-muted border border-border'
                    }`}
                  >
                    <Text
                      className={`font-bold text-xs ${cccdUploaded ? 'text-white' : 'text-muted'}`}
                    >
                      Gửi yêu cầu xác minh
                    </Text>
                  </Pressable>
                </View>
              )}

              {/* Stepper Card */}
              <View className="bg-white border border-border rounded-2xl p-4 gap-4">
                <View className="flex-row justify-between items-center">
                  <Text className="font-display text-xs font-bold text-fg">
                    {role === 'tenant'
                      ? 'Vinhomes Central Park #102'
                      : activeProperty.name}
                  </Text>
                  <Badge variant="primary">
                    Hợp đồng:{' '}
                    {role === 'tenant' ? 'CTR-2026-0048' : activeProperty.code}
                  </Badge>
                </View>

                {/* Progress bar */}
                <View className="gap-1.5">
                  <View className="flex-row justify-between text-[10px] text-muted">
                    <Text className="font-bold uppercase">
                      Tiến độ tiến trình
                    </Text>
                    <Text className="font-mono font-bold text-primary">
                      {progressPercent()}%
                    </Text>
                  </View>
                  <View className="h-2 w-full bg-surface-muted rounded-full overflow-hidden border border-border/20">
                    <View
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${progressPercent()}%` }}
                    />
                  </View>
                </View>

                {/* Stepper Actions Alert Box */}
                {!isKycVerified ? (
                  <View className="bg-warning-soft border border-warning/20 rounded-xl p-3 flex-row items-center gap-2 text-left">
                    <Ionicons
                      name="alert-circle"
                      size={16}
                      color="#D08770"
                      className="shrink-0"
                    />
                    <Text className="text-[10px] text-muted leading-4 flex-1">
                      Vui lòng hoàn thành xác minh danh tính KYC ở thẻ phía trên
                      để tiếp tục bước nộp cọc hoặc ký hợp đồng.
                    </Text>
                  </View>
                ) : (
                  !depositPaid && (
                    <View className="bg-warning-soft border border-warning/20 rounded-xl p-3 flex-row justify-between items-center">
                      <View className="flex-1 pr-3">
                        <Text className="font-semibold text-xs text-warning">
                          Đặt cọc giữ chỗ căn hộ
                        </Text>
                        <Text className="text-[10px] text-muted mt-0.5">
                          {role === 'tenant'
                            ? 'Vui lòng thanh toán cọc ký quỹ để tiếp tục bước ký kết hợp đồng.'
                            : 'Khách thuê đang nộp tiền cọc ký quỹ lên Smart Contract.'}
                        </Text>
                      </View>
                      {role === 'tenant' ? (
                        <Pressable
                          onPress={handlePayDeposit}
                          className="bg-warning px-3 py-2 rounded-lg"
                        >
                          <Text className="font-bold text-[10px] text-white">
                            Nộp cọc 18M
                          </Text>
                        </Pressable>
                      ) : (
                        <Text className="font-bold text-[10px] text-muted">
                          Chờ khách...
                        </Text>
                      )}
                    </View>
                  )
                )}

                {depositPaid && !contractSigned && (
                  <View className="bg-accent-soft border border-accent/20 rounded-xl p-3 flex-row justify-between items-center">
                    <View className="flex-1 pr-3">
                      <Text className="font-semibold text-xs text-fg">
                        Ký kết hợp đồng thông minh
                      </Text>
                      <Text className="text-[10px] text-muted mt-0.5">
                        {role === 'tenant'
                          ? 'Vui lòng kiểm tra điều khoản và ký hợp đồng số bằng chữ ký mật mã.'
                          : 'Khách đã nộp cọc. Vui lòng ký số duyệt hợp đồng cho thuê.'}
                      </Text>
                    </View>
                    <Pressable
                      onPress={handleOpenContractModal}
                      className="bg-primary px-3 py-2 rounded-lg"
                    >
                      <Text className="font-bold text-[10px] text-white">
                        Đọc & Ký
                      </Text>
                    </Pressable>
                  </View>
                )}

                {contractSigned && !firstMonthPaid && (
                  <View className="bg-success-soft border border-success/20 rounded-xl p-3 flex-row justify-between items-center">
                    <View className="flex-1 pr-3">
                      <Text className="font-semibold text-xs text-success">
                        Thanh toán tháng tiền đầu tiên
                      </Text>
                      <Text className="text-[10px] text-muted mt-0.5">
                        {role === 'tenant'
                          ? 'Hợp đồng đã ký xong. Vui lòng đóng tiền thuê tháng đầu để bàn giao phòng.'
                          : 'Đang đợi khách thuê chuyển tiền nhà tháng đầu để bàn giao khóa phòng.'}
                      </Text>
                    </View>
                    {role === 'tenant' ? (
                      <Pressable
                        onPress={handlePayRent}
                        className="bg-success px-3 py-2 rounded-lg"
                      >
                        <Text className="font-bold text-[10px] text-white">
                          Đóng tiền nhà
                        </Text>
                      </Pressable>
                    ) : (
                      <Text className="font-bold text-[10px] text-muted">
                        Chờ đóng...
                      </Text>
                    )}
                  </View>
                )}

                {firstMonthPaid && !handoverSigned && (
                  <View className="bg-primary-soft border border-primary/20 rounded-xl p-3 flex-row justify-between items-center">
                    <View className="flex-1 pr-3">
                      <Text className="font-semibold text-xs text-primary">
                        Biên bản nghiệm thu bàn giao
                      </Text>
                      <Text className="text-[10px] text-muted mt-0.5">
                        Cùng kiểm tra trang thiết bị và ký biên bản giao nhận
                        phòng.
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => setShowHandoverModal(true)}
                      className="bg-primary px-3 py-2 rounded-lg"
                    >
                      <Text className="font-bold text-[10px] text-white">
                        Nghiệm thu
                      </Text>
                    </Pressable>
                  </View>
                )}

                {handoverSigned && !leaseTerminated && (
                  <View className="bg-success-soft border border-success/20 rounded-xl p-3 gap-2.5">
                    <View className="flex-row justify-between items-center">
                      <Text className="font-semibold text-xs text-success">
                        Hợp đồng đang hoạt động
                      </Text>
                      <Badge variant="success">Active</Badge>
                    </View>
                    <Text className="text-[10px] text-muted leading-4">
                      Bạn đang sở hữu quyền truy cập căn hộ. Mọi giao dịch được
                      ghi lại vĩnh viễn trên blockchain.
                    </Text>
                    <View className="gap-2">
                      <Pressable
                        onPress={handleViewSignedContract}
                        className="bg-primary-soft border border-primary/20 px-3 py-2 rounded-lg items-center flex-row justify-center gap-1"
                      >
                        <Ionicons
                          name="document-text"
                          size={11}
                          color="#C65A3A"
                        />
                        <Text className="font-bold text-[10px] text-primary">
                          Xem hợp đồng đã ký
                        </Text>
                      </Pressable>
                      <View className="flex-row gap-2">
                        <Pressable
                          onPress={() => setShowHandoverArchiveModal(true)}
                          className="bg-surface border border-border px-3 py-2 rounded-lg flex-1 items-center justify-center"
                        >
                          <Text className="font-bold text-[10px] text-fg">
                            Biên bản đã ký
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={handleTerminateLease}
                          className="bg-danger px-3 py-2 rounded-lg flex-1 items-center justify-center"
                        >
                          <Text className="font-bold text-[10px] text-white">
                            Yêu cầu thanh lý
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  </View>
                )}

                {leaseTerminated && (
                  <View className="bg-success-soft border border-success/20 rounded-xl p-3 flex-row items-start gap-2.5">
                    <Ionicons
                      name="checkmark-circle"
                      size={16}
                      color="#6B8E4E"
                    />
                    <View className="flex-1">
                      <Text className="font-semibold text-xs text-success">
                        Hợp đồng đã thanh lý
                      </Text>
                      <Text className="text-[10px] text-muted mt-0.5 leading-4">
                        Tiền đặt cọc bảo chứng giữ tại TPBank/Techcombank đã
                        được giải tỏa hoàn trả tự động an toàn về tài khoản của
                        bạn.
                      </Text>
                    </View>
                  </View>
                )}
              </View>

              {/* Progress Steps Timeline */}
              <View className="bg-white border border-border rounded-2xl p-4 gap-4">
                <Text className="font-display font-bold text-xs text-fg">
                  Hành trình hợp đồng
                </Text>

                <View className="pl-4 border-l-2 border-border/60 gap-6">
                  {/* Step 1 */}
                  <View className="relative pl-6">
                    <View className="absolute -left-[30px] top-0 h-6 w-6 rounded-full bg-success items-center justify-center">
                      <Ionicons name="checkmark" size={12} color="#FFFDF9" />
                    </View>
                    <Text className="font-semibold text-xs text-fg">
                      Đặt lịch xem nhà
                    </Text>
                    <Text className="text-[10px] text-muted mt-0.5">
                      Xác nhận ngày 09/06/2026 14:00
                    </Text>
                  </View>

                  {/* Step 2 */}
                  <View className="relative pl-6">
                    <View
                      className={`absolute -left-[30px] top-0 h-6 w-6 rounded-full items-center justify-center ${
                        depositPaid ? 'bg-success' : 'bg-primary'
                      }`}
                    >
                      {depositPaid ? (
                        <Ionicons name="checkmark" size={12} color="#FFFDF9" />
                      ) : (
                        <Text className="font-bold text-[10px] text-white">
                          2
                        </Text>
                      )}
                    </View>
                    <Text className="font-semibold text-xs text-fg">
                      Thanh toán cọc ký quỹ
                    </Text>
                    <Text className="text-[10px] text-muted mt-0.5">
                      {depositPaid
                        ? 'Đã chuyển tiền bảo chứng vào Techcombank/TPBank'
                        : 'Đang chờ chuyển khoản cọc bảo chứng'}
                    </Text>
                  </View>

                  {/* Step 3 */}
                  <View className="relative pl-6">
                    <View
                      className={`absolute -left-[30px] top-0 h-6 w-6 rounded-full items-center justify-center ${
                        contractSigned
                          ? 'bg-success'
                          : depositPaid
                            ? 'bg-primary'
                            : 'bg-surface-muted border border-border'
                      }`}
                    >
                      {contractSigned ? (
                        <Ionicons name="checkmark" size={12} color="#FFFDF9" />
                      ) : (
                        <Text
                          className={`font-bold text-[10px] ${depositPaid ? 'text-white' : 'text-muted'}`}
                        >
                          3
                        </Text>
                      )}
                    </View>
                    <Text className="font-semibold text-xs text-fg">
                      Chữ ký số hợp đồng
                    </Text>
                    <Text className="text-[10px] text-muted mt-0.5">
                      {contractSigned
                        ? 'Hợp đồng đã ký bằng chứng chỉ Fabric CA'
                        : 'Chờ xác thực ký số điện tử X.509'}
                    </Text>
                  </View>

                  {/* Step 4 */}
                  <View className="relative pl-6">
                    <View
                      className={`absolute -left-[30px] top-0 h-6 w-6 rounded-full items-center justify-center ${
                        handoverSigned
                          ? 'bg-success'
                          : firstMonthPaid
                            ? 'bg-primary'
                            : 'bg-surface-muted border border-border'
                      }`}
                    >
                      {handoverSigned ? (
                        <Ionicons name="checkmark" size={12} color="#FFFDF9" />
                      ) : (
                        <Text
                          className={`font-bold text-[10px] ${firstMonthPaid ? 'text-white' : 'text-muted'}`}
                        >
                          4
                        </Text>
                      )}
                    </View>
                    <Text className="font-semibold text-xs text-fg">
                      Bàn giao & Nghiệm thu phòng
                    </Text>
                    <Text className="text-[10px] text-muted mt-0.5">
                      {handoverSigned
                        ? 'Đã giao chìa khóa phòng và ký số biên bản'
                        : 'Nghiệm thu thiết bị và ký số biên bản bàn giao'}
                    </Text>
                  </View>
                </View>
              </View>

              {role === 'landlord' && (
                <>
                  <LandlordKpis />
                  <LandlordAlerts />
                  <LandlordTenantInfo propertyId={activePropertyId} />
                  <LandlordContractSummary />
                  <LandlordAppointments />
                </>
              )}
            </View>
          )}

          {/* TAB 2: BILLS & REVENUE */}
          {activeTab === 'bills' && (
            <View className="gap-4">
              {/* Financial analysis SVG Chart */}
              <View className="bg-white border border-border rounded-2xl p-4 gap-3">
                <View className="flex-row justify-between items-center">
                  <View className="flex-1 pr-2">
                    <Text className="font-display font-bold text-xs text-fg">
                      {role === 'tenant'
                        ? 'Phân bổ chi phí hàng tháng'
                        : 'Báo cáo doanh thu ròng'}
                    </Text>
                    <Text className="text-[9px] text-muted mt-0.5">
                      Đơn vị: Việt Nam Đồng (VND)
                    </Text>
                  </View>
                  <Pressable
                    onPress={() =>
                      Alert.alert(
                        'Tải xuống',
                        'Đã tải thành công file hóa đơn PDF tháng này.'
                      )
                    }
                    className="bg-surface border border-border rounded-xl px-2.5 py-1.5 active:bg-surface-muted"
                  >
                    <Text className="font-bold text-[9px] text-fg">
                      Xuất PDF
                    </Text>
                  </Pressable>
                </View>

                {/* SVG Visual Rendering */}
                <View className="h-44 bg-surface-muted/30 border border-border/40 rounded-xl items-center justify-center p-2">
                  {role === 'tenant' ? (
                    /* Bar Chart */
                    <Svg width="280" height="150" viewBox="0 0 280 150">
                      <Line
                        x1="30"
                        y1="10"
                        x2="30"
                        y2="120"
                        stroke="#E3D8D0"
                        strokeWidth="1"
                      />
                      <Line
                        x1="30"
                        y1="120"
                        x2="270"
                        y2="120"
                        stroke="#E3D8D0"
                        strokeWidth="1"
                      />

                      <Line
                        x1="30"
                        y1="40"
                        x2="270"
                        y2="40"
                        stroke="#E3D8D0"
                        strokeWidth="1"
                        strokeDasharray="3"
                      />
                      <Line
                        x1="30"
                        y1="80"
                        x2="270"
                        y2="80"
                        stroke="#E3D8D0"
                        strokeWidth="1"
                        strokeDasharray="3"
                      />

                      {/* Y Label */}
                      <SvgText
                        x="25"
                        y="43"
                        textAnchor="end"
                        fill="#A49389"
                        fontSize="8"
                        fontWeight="bold"
                      >
                        18M
                      </SvgText>
                      <SvgText
                        x="25"
                        y="83"
                        textAnchor="end"
                        fill="#A49389"
                        fontSize="8"
                        fontWeight="bold"
                      >
                        5M
                      </SvgText>
                      <SvgText
                        x="25"
                        y="123"
                        textAnchor="end"
                        fill="#A49389"
                        fontSize="8"
                        fontWeight="bold"
                      >
                        0
                      </SvgText>

                      {/* Bar 1 - Rent (18M) */}
                      <Rect
                        x="50"
                        y="40"
                        width="25"
                        height="80"
                        rx="3"
                        fill="#C65A3A"
                      />
                      <SvgText
                        x="62.5"
                        y="32"
                        textAnchor="middle"
                        fill="#C65A3A"
                        fontSize="8"
                        fontWeight="bold"
                      >
                        18M
                      </SvgText>
                      <SvgText
                        x="62.5"
                        y="132"
                        textAnchor="middle"
                        fill="#2B211E"
                        fontSize="8"
                      >
                        Thuê
                      </SvgText>

                      {/* Bar 2 - Elec (850k) */}
                      <Rect
                        x="105"
                        y="110"
                        width="25"
                        height="10"
                        rx="3"
                        fill="#F2B66D"
                      />
                      <SvgText
                        x="117.5"
                        y="102"
                        textAnchor="middle"
                        fill="#7A6A61"
                        fontSize="8"
                        fontWeight="bold"
                      >
                        850k
                      </SvgText>
                      <SvgText
                        x="117.5"
                        y="132"
                        textAnchor="middle"
                        fill="#2B211E"
                        fontSize="8"
                      >
                        Điện
                      </SvgText>

                      {/* Bar 3 - Water (250k) */}
                      <Rect
                        x="160"
                        y="116"
                        width="25"
                        height="4"
                        rx="2"
                        fill="#6B8E4E"
                      />
                      <SvgText
                        x="172.5"
                        y="108"
                        textAnchor="middle"
                        fill="#7A6A61"
                        fontSize="8"
                        fontWeight="bold"
                      >
                        250k
                      </SvgText>
                      <SvgText
                        x="172.5"
                        y="132"
                        textAnchor="middle"
                        fill="#2B211E"
                        fontSize="8"
                      >
                        Nước
                      </SvgText>

                      {/* Bar 4 - Service (450k) */}
                      <Rect
                        x="215"
                        y="114"
                        width="25"
                        height="6"
                        rx="2"
                        fill="#A49389"
                      />
                      <SvgText
                        x="227.5"
                        y="106"
                        textAnchor="middle"
                        fill="#7A6A61"
                        fontSize="8"
                        fontWeight="bold"
                      >
                        450k
                      </SvgText>
                      <SvgText
                        x="227.5"
                        y="132"
                        textAnchor="middle"
                        fill="#2B211E"
                        fontSize="8"
                      >
                        QLý
                      </SvgText>
                    </Svg>
                  ) : (
                    /* Line Chart */
                    <Svg width="280" height="150" viewBox="0 0 280 150">
                      <Line
                        x1="35"
                        y1="10"
                        x2="35"
                        y2="120"
                        stroke="#E3D8D0"
                        strokeWidth="1"
                      />
                      <Line
                        x1="35"
                        y1="120"
                        x2="270"
                        y2="120"
                        stroke="#E3D8D0"
                        strokeWidth="1"
                      />

                      <Line
                        x1="35"
                        y1="35"
                        x2="270"
                        y2="35"
                        stroke="#E3D8D0"
                        strokeWidth="1"
                        strokeDasharray="3"
                      />
                      <Line
                        x1="35"
                        y1="75"
                        x2="270"
                        y2="75"
                        stroke="#E3D8D0"
                        strokeWidth="1"
                        strokeDasharray="3"
                      />

                      {/* Y Label */}
                      <SvgText
                        x="30"
                        y="38"
                        textAnchor="end"
                        fill="#A49389"
                        fontSize="8"
                        fontWeight="bold"
                      >
                        20M
                      </SvgText>
                      <SvgText
                        x="30"
                        y="78"
                        textAnchor="end"
                        fill="#A49389"
                        fontSize="8"
                        fontWeight="bold"
                      >
                        10M
                      </SvgText>
                      <SvgText
                        x="30"
                        y="123"
                        textAnchor="end"
                        fill="#A49389"
                        fontSize="8"
                        fontWeight="bold"
                      >
                        0
                      </SvgText>

                      {/* Area Under Line */}
                      <Path
                        d="M 50 120 L 50 40 L 90 40 L 130 42 L 170 40 L 210 40 L 250 50 L 250 120 Z"
                        fill="rgba(198, 90, 58, 0.08)"
                      />
                      <Path
                        d="M 50 40 L 90 40 L 130 42 L 170 40 L 210 40 L 250 50"
                        fill="none"
                        stroke="#C65A3A"
                        strokeWidth="2"
                      />

                      <Circle cx="50" cy="40" r="3" fill="#C65A3A" />
                      <Circle cx="90" cy="40" r="3" fill="#C65A3A" />
                      <Circle cx="130" cy="42" r="3" fill="#C65A3A" />
                      <Circle cx="170" cy="40" r="3" fill="#C65A3A" />
                      <Circle cx="210" cy="40" r="3" fill="#C65A3A" />
                      <Circle cx="250" cy="50" r="3" fill="#C65A3A" />

                      {/* Month Label */}
                      <SvgText
                        x="50"
                        y="132"
                        textAnchor="middle"
                        fill="#2B211E"
                        fontSize="8"
                      >
                        Th1
                      </SvgText>
                      <SvgText
                        x="90"
                        y="132"
                        textAnchor="middle"
                        fill="#2B211E"
                        fontSize="8"
                      >
                        Th2
                      </SvgText>
                      <SvgText
                        x="130"
                        y="132"
                        textAnchor="middle"
                        fill="#2B211E"
                        fontSize="8"
                      >
                        Th3
                      </SvgText>
                      <SvgText
                        x="170"
                        y="132"
                        textAnchor="middle"
                        fill="#2B211E"
                        fontSize="8"
                      >
                        Th4
                      </SvgText>
                      <SvgText
                        x="210"
                        y="132"
                        textAnchor="middle"
                        fill="#2B211E"
                        fontSize="8"
                      >
                        Th5
                      </SvgText>
                      <SvgText
                        x="250"
                        y="132"
                        textAnchor="middle"
                        fill="#2B211E"
                        fontSize="8"
                      >
                        Th6
                      </SvgText>
                    </Svg>
                  )}
                </View>
              </View>

              {/* Transactions List */}
              <View className="bg-white border border-border rounded-2xl p-4 gap-3">
                <Text className="font-display font-bold text-xs text-fg">
                  {role === 'tenant'
                    ? 'Hóa đơn cần thanh toán'
                    : 'Khoản ký quỹ & dòng tiền'}
                </Text>

                <View className="gap-2.5">
                  {role === 'tenant' ? (
                    bills.map(b => (
                      <View
                        key={b.id}
                        className="border border-border/60 rounded-xl p-3 flex-row justify-between items-center bg-surface/50"
                      >
                        <View className="flex-1 pr-2">
                          <Text className="font-semibold text-xs text-fg">
                            {b.title}
                          </Text>
                          <Text className="text-[10px] text-muted mt-0.5">
                            Hạn: {b.dueDate}
                          </Text>
                        </View>
                        <View className="items-end gap-1.5">
                          <Text className="font-bold text-xs text-fg">
                            {b.amount.toLocaleString()} VND
                          </Text>
                          <Badge
                            variant={
                              b.status === 'paid' ? 'success' : 'warning'
                            }
                          >
                            {b.status === 'paid' ? 'Đã đóng' : 'Chờ thanh toán'}
                          </Badge>
                        </View>
                      </View>
                    ))
                  ) : (
                    <>
                      {/* Landlord Income list */}
                      <View className="border border-border/60 rounded-xl p-3 flex-row justify-between items-center bg-surface/50">
                        <View className="flex-1">
                          <Text className="font-semibold text-xs text-fg">
                            Tiền cọc giữ chỗ (Ký quỹ Smart Contract)
                          </Text>
                          <Text className="text-[10px] text-muted mt-0.5">
                            Đã băm mã hóa giao dịch Fabric Ledger
                          </Text>
                        </View>
                        <View className="items-end gap-1">
                          <Text className="font-bold text-xs text-fg">
                            18.000.000 VND
                          </Text>
                          <Badge variant="success">Khóa ký quỹ</Badge>
                        </View>
                      </View>

                      <View className="border border-border/60 rounded-xl p-3 flex-row justify-between items-center bg-surface/50">
                        <View className="flex-1">
                          <Text className="font-semibold text-xs text-fg">
                            Tiền nhà tháng đầu (Rút về ví)
                          </Text>
                          <Text className="text-[10px] text-muted mt-0.5">
                            {firstMonthPaid
                              ? 'Giao dịch hoàn tất'
                              : 'Đang chờ đóng'}
                          </Text>
                        </View>
                        <View className="items-end gap-1">
                          <Text className="font-bold text-xs text-fg">
                            18.000.000 VND
                          </Text>
                          <Badge
                            variant={firstMonthPaid ? 'success' : 'warning'}
                          >
                            {firstMonthPaid ? 'Đã thu ví' : 'Chờ đóng'}
                          </Badge>
                        </View>
                      </View>
                    </>
                  )}
                </View>
              </View>

              {role === 'landlord' && (
                <>
                  <LandlordEscrow />
                  <LandlordProfit />
                </>
              )}
            </View>
          )}

          {/* TAB 3: MAINTENANCE & INCIDENTS */}
          {activeTab === 'maintenance' && (
            <View className="gap-4">
              {/* Tenant Incident Submission Form */}
              {role === 'tenant' && (
                <View className="bg-white border border-border rounded-2xl p-4 gap-3">
                  <Text className="font-display font-bold text-xs text-fg">
                    Báo cáo lỗi thiết bị căn hộ
                  </Text>

                  <View className="gap-3">
                    <View className="gap-1">
                      <Text className="font-body text-[10px] text-muted">
                        Tiêu đề lỗi
                      </Text>
                      <TextInput
                        value={newTicketTitle}
                        onChangeText={setNewTicketTitle}
                        placeholder="Ví dụ: Rò rỉ nước nhà vệ sinh, hỏng đèn..."
                        className="border border-border rounded-xl px-3.5 py-2 text-xs text-fg bg-surface-muted/20"
                      />
                    </View>

                    <View className="gap-1">
                      <Text className="font-body text-[10px] text-muted">
                        Mô tả sự cố chi tiết
                      </Text>
                      <TextInput
                        value={newTicketDesc}
                        onChangeText={setNewTicketDesc}
                        placeholder="Mô tả cụ thể vị trí thiết bị và tình trạng hỏng..."
                        multiline
                        numberOfLines={2}
                        className="border border-border rounded-xl px-3.5 py-2 text-xs text-fg bg-surface-muted/20"
                      />
                    </View>

                    <Pressable
                      onPress={handleNewMaintenanceTicket}
                      className="bg-primary rounded-xl py-2.5 items-center active:opacity-90 mt-1"
                    >
                      <Text className="font-bold text-xs text-white">
                        Gửi yêu cầu bảo trì
                      </Text>
                    </Pressable>
                  </View>
                </View>
              )}

              {/* Tickets List */}
              <View className="bg-white border border-border rounded-2xl p-4 gap-3">
                <Text className="font-display font-bold text-xs text-fg">
                  {role === 'tenant'
                    ? 'Lịch sử sự cố bảo trì'
                    : 'Danh sách lỗi cần phê duyệt'}
                </Text>

                <View className="gap-3">
                  {maintenanceTickets.map(t => (
                    <View
                      key={t.id}
                      className="border border-border/60 rounded-xl p-3 gap-2 bg-surface/50"
                    >
                      <View className="flex-row justify-between items-center">
                        <Text className="font-bold text-xs text-fg">
                          {t.title}
                        </Text>
                        <Badge
                          variant={
                            t.status === 'completed'
                              ? 'success'
                              : t.status === 'processing'
                                ? 'primary'
                                : 'warning'
                          }
                        >
                          {t.status === 'completed'
                            ? 'Đã xong'
                            : t.status === 'processing'
                              ? 'Đang sửa'
                              : 'Chờ duyệt'}
                        </Badge>
                      </View>

                      <Text className="text-[10px] text-muted leading-4">
                        {t.description}
                      </Text>

                      {t.cost && (
                        <Text className="font-display font-bold text-[9px] text-primary">
                          Phí bảo trì: {t.cost.toLocaleString()} VND (Khấu trừ
                          Smart Contract)
                        </Text>
                      )}

                      {/* Landlord Action Button */}
                      {role === 'landlord' && t.status === 'pending' && (
                        <Pressable
                          onPress={() => handleApproveTicket(t.id)}
                          className="bg-primary rounded-lg py-2 items-center active:opacity-85 mt-1"
                        >
                          <Text className="font-bold text-[9px] text-white">
                            Phê duyệt & Gọi thợ sửa
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  ))}
                </View>
              </View>

              {role === 'landlord' && <LandlordReviews />}
            </View>
          )}

          {/* TAB 4: NHẬT KÝ GIAO DỊCH */}
          {activeTab === 'blockchain' && (
            <View className="bg-white border border-border rounded-2xl p-4 gap-4">
              <View className="gap-1">
                <Text className="font-display font-bold text-xs text-fg">
                  Nhật ký giao dịch
                </Text>
                <Text className="text-[10px] text-muted leading-4">
                  Tất cả hoạt động quan trọng trong hợp đồng thuê nhà đều được
                  ghi nhận và bảo vệ an toàn, không thể sửa đổi hay giả mạo.
                </Text>
              </View>

              <View className="pl-4 border-l-2 border-border/60 gap-4">
                {blockchainLogs.map(log => {
                  const eventConfig: Record<
                    string,
                    {
                      label: string
                      icon: keyof typeof Ionicons.glyphMap
                      details: { field: string; value: string }[]
                    }
                  > = {
                    LEASE_DEPLOYED: {
                      label: 'Khởi tạo hợp đồng thuê nhà',
                      icon: 'document-text',
                      details: [
                        { field: 'Mã hợp đồng', value: 'CTR-2026-0048' },
                        {
                          field: 'Bất động sản',
                          value: 'Vinhomes Central Park - Căn hộ #102, 75m²',
                        },
                        {
                          field: 'Bên cho thuê',
                          value: 'Lê Hoàng Minh (CCCD: 012093005678)',
                        },
                        {
                          field: 'Bên thuê',
                          value: 'Nguyễn Văn A (CCCD: 038096001234)',
                        },
                        {
                          field: 'Thời hạn',
                          value: '12 tháng (10/06/2026 → 10/06/2027)',
                        },
                        { field: 'Giá thuê', value: '18.000.000 VNĐ/tháng' },
                        { field: 'Tiền cọc', value: '18.000.000 VNĐ' },
                      ],
                    },
                    TENANT_KYC_VERIFIED: {
                      label: 'Xác minh danh tính khách thuê',
                      icon: 'person-circle',
                      details: [
                        { field: 'Họ và tên', value: 'NGUYỄN VĂN A' },
                        { field: 'Số CCCD', value: '038096001234' },
                        { field: 'Ngày sinh', value: '15/08/1996' },
                        {
                          field: 'Xác minh',
                          value: 'OCR CCCD + eKYC khuôn mặt',
                        },
                        {
                          field: 'Chứng chỉ',
                          value: 'org1.tenant.nguyen_van_a (X.509)',
                        },
                      ],
                    },
                    LANDLORD_KYC_VERIFIED: {
                      label: 'Xác minh danh tính chủ nhà',
                      icon: 'person-circle',
                      details: [
                        { field: 'Họ và tên', value: 'LÊ HOÀNG MINH' },
                        { field: 'Số CCCD', value: '012093005678' },
                        { field: 'Ngày sinh', value: '20/12/1985' },
                        {
                          field: 'Xác minh',
                          value: 'OCR CCCD + eKYC khuôn mặt',
                        },
                        {
                          field: 'Chứng chỉ',
                          value: 'org1.landlord.le_hoang_minh (X.509)',
                        },
                      ],
                    },
                    DEPOSIT_CONFIRMED: {
                      label: 'Thanh toán tiền đặt cọc thành công',
                      icon: 'cash',
                      details: [
                        { field: 'Số tiền', value: '18.000.000 VNĐ' },
                        {
                          field: 'Người chuyển',
                          value: 'Nguyễn Văn A (Techcombank)',
                        },
                        {
                          field: 'Ngân hàng giữ',
                          value: 'Techcombank - TK ký quỹ trung gian',
                        },
                        {
                          field: 'Trạng thái',
                          value: 'Đã khóa bảo chứng an toàn',
                        },
                      ],
                    },
                    TENANT_SIGNED: {
                      label: 'Khách thuê ký hợp đồng',
                      icon: 'create',
                      details: [
                        { field: 'Người ký', value: 'Nguyễn Văn A' },
                        { field: 'Mã hợp đồng', value: 'CTR-2026-0048' },
                        {
                          field: 'Ký số bằng',
                          value: 'Fabric CA X.509 (ECDSA P-256)',
                        },
                      ],
                    },
                    LANDLORD_SIGNED: {
                      label: 'Chủ nhà ký duyệt hợp đồng',
                      icon: 'create',
                      details: [
                        { field: 'Người ký', value: 'Lê Hoàng Minh' },
                        { field: 'Mã hợp đồng', value: 'CTR-2026-0048' },
                        {
                          field: 'Ký số bằng',
                          value: 'Fabric CA X.509 (ECDSA P-256)',
                        },
                      ],
                    },
                    RENT_PAID_CONFIRMED: {
                      label: 'Thanh toán tiền thuê hàng tháng',
                      icon: 'card',
                      details: [
                        { field: 'Kỳ', value: 'Tháng 06/2026' },
                        { field: 'Số tiền', value: '18.000.000 VNĐ' },
                        {
                          field: 'Chuyển từ',
                          value: 'Nguyễn Văn A (Techcombank)',
                        },
                        { field: 'Nhận vào', value: 'Lê Hoàng Minh (TPBank)' },
                      ],
                    },
                    HANDOVER_SIGNED: {
                      label: 'Ký biên bản bàn giao căn hộ',
                      icon: 'key',
                      details: [
                        {
                          field: 'Phòng khách',
                          value: '✓ Sofa, điều hòa — Tốt',
                        },
                        { field: 'Phòng ngủ', value: '✓ Giường, tủ — Tốt' },
                        { field: 'Nhà bếp', value: '✓ Bếp từ, tủ lạnh — Tốt' },
                        {
                          field: 'Nhà tắm',
                          value: '✓ Vòi sen, bình nóng lạnh — Tốt',
                        },
                      ],
                    },
                    LEASE_TERMINATED: {
                      label: 'Thanh lý hợp đồng & hoàn cọc',
                      icon: 'checkmark-done-circle',
                      details: [
                        { field: 'Lý do', value: 'Hết hạn hợp đồng 12 tháng' },
                        { field: 'Tiền cọc', value: '18.000.000 VNĐ' },
                        { field: 'Khấu trừ', value: '0 VNĐ' },
                        {
                          field: 'Hoàn trả về',
                          value: 'Techcombank - 19023456789012',
                        },
                      ],
                    },
                    MAINTENANCE_APPROVED_BY_LANDLORD: {
                      label: 'Phê duyệt yêu cầu bảo trì',
                      icon: 'build',
                      details: [
                        { field: 'Sự cố', value: 'Hỏng vòi nước nhà tắm' },
                        { field: 'Chi phí', value: '250.000 VNĐ' },
                        {
                          field: 'Phê duyệt',
                          value: 'Lê Hoàng Minh (Chủ nhà)',
                        },
                      ],
                    },
                  }
                  const cfg = eventConfig[log.event] ?? {
                    label: log.event,
                    icon: 'document' as keyof typeof Ionicons.glyphMap,
                    details: [],
                  }
                  const shortHash = `${log.hash.substring(0, 10)}…${log.hash.substring(log.hash.length - 6)}`
                  const isExpanded = expandedLogId === log.id

                  return (
                    <View key={log.id} className="relative gap-1.5 pb-1">
                      <View className="absolute -left-[23px] top-1.5 h-2 w-2 rounded-full bg-success" />
                      <View className="flex-row justify-between items-center">
                        <View className="flex-row items-center gap-1.5 flex-1 mr-2">
                          <View className="h-5 w-5 rounded bg-primary-soft items-center justify-center">
                            <Ionicons
                              name={cfg.icon}
                              size={11}
                              color="#C65A3A"
                            />
                          </View>
                          <Text
                            className="font-bold text-[10px] text-fg flex-1"
                            numberOfLines={1}
                          >
                            {cfg.label}
                          </Text>
                        </View>
                        <Text className="text-[8px] text-muted">
                          {log.timestamp}
                        </Text>
                      </View>
                      <View className="flex-row justify-between items-center">
                        <Text
                          className="font-mono text-[8px] text-primary"
                          numberOfLines={1}
                        >
                          Mã xác nhận: {shortHash}
                        </Text>
                        <View className="bg-success-soft border border-success/20 px-1.5 py-0.5 rounded flex-row items-center gap-0.5">
                          <Ionicons
                            name="checkmark-circle"
                            size={8}
                            color="#6B8E4E"
                          />
                          <Text className="text-[7px] font-bold text-success">
                            Đã xác nhận
                          </Text>
                        </View>
                      </View>

                      {/* Nút xem chi tiết */}
                      {cfg.details.length > 0 && (
                        <>
                          <Pressable
                            onPress={() =>
                              setExpandedLogId(prev =>
                                prev === log.id ? null : log.id
                              )
                            }
                            className="flex-row items-center gap-1 pt-0.5"
                          >
                            <Ionicons
                              name={isExpanded ? 'chevron-up' : 'chevron-down'}
                              size={12}
                              color="#C65A3A"
                            />
                            <Text className="text-[10px] font-semibold text-primary">
                              {isExpanded
                                ? 'Ẩn chi tiết'
                                : 'Xem chi tiết biên bản'}
                            </Text>
                          </Pressable>

                          {isExpanded && (
                            <View className="bg-surface-muted/30 border border-border/50 rounded-xl p-3 gap-1.5 mt-0.5">
                              <View className="flex-row items-center gap-1 pb-1.5 border-b border-border/40">
                                <Ionicons
                                  name="document-text"
                                  size={10}
                                  color="#C65A3A"
                                />
                                <Text className="text-[9px] font-bold text-fg uppercase tracking-wide">
                                  Nội dung biên bản đã ghi nhận
                                </Text>
                              </View>
                              {cfg.details.map((d, i) => (
                                <View
                                  key={i}
                                  className="flex-row gap-2 py-0.5 border-b border-border/20 last:border-0"
                                >
                                  <Text className="text-[9px] text-muted font-medium w-[90px]">
                                    {d.field}:
                                  </Text>
                                  <Text className="text-[9px] text-fg font-semibold flex-1">
                                    {d.value}
                                  </Text>
                                </View>
                              ))}
                            </View>
                          )}
                        </>
                      )}
                    </View>
                  )
                })}
              </View>
            </View>
          )}

          {/* TAB 5: SECURITY & SETTINGS */}
          {activeTab === 'security' && (
            <View className="gap-4">
              {/* Passkeys */}
              <View className="bg-white border border-border rounded-2xl p-4 gap-2.5">
                <Text className="font-display font-bold text-xs text-fg">
                  Xác thực bằng Passkeys
                </Text>
                <Text className="text-[10px] text-muted leading-4">
                  Đăng nhập và ký giao dịch sinh trắc học (vân tay, khuôn mặt)
                  an toàn cao.
                </Text>
                {hasPasskey ? (
                  <View className="flex-row items-center gap-1.5 mt-1 bg-success-soft border border-success/20 p-2 rounded-lg">
                    <Ionicons
                      name="checkmark-circle"
                      size={14}
                      color="#6B8E4E"
                    />
                    <Text className="font-bold text-[9px] text-success">
                      Thiết bị hiện tại đã được đăng ký.
                    </Text>
                  </View>
                ) : (
                  <Pressable
                    onPress={() => {
                      setHasPasskey(true)
                      Alert.alert(
                        'Thành công',
                        'Đăng ký Passkeys vân tay/khuôn mặt thành công!'
                      )
                    }}
                    className="bg-primary rounded-xl py-2 items-center active:opacity-90 mt-1"
                  >
                    <Text className="font-bold text-xs text-white">
                      Đăng ký thiết bị hiện tại
                    </Text>
                  </Pressable>
                )}
              </View>

              {/* Active Sessions */}
              <View className="bg-white border border-border rounded-2xl p-4 gap-3">
                <Text className="font-display font-bold text-xs text-fg">
                  Thiết bị & Phiên hoạt động
                </Text>

                <View className="gap-2.5">
                  {activeSessions.map(s => (
                    <View
                      key={s.id}
                      className="flex-row justify-between items-center border border-border/60 p-2.5 rounded-xl bg-surface/50"
                    >
                      <View className="flex-1 pr-2">
                        <Text className="font-semibold text-xs text-fg">
                          {s.device}
                        </Text>
                        <Text className="text-[9px] text-muted mt-0.5">
                          IP: {s.ip} • {s.location}
                        </Text>
                      </View>
                      <View className="items-end gap-1">
                        <Text className="text-[8px] text-muted">
                          {s.lastActive}
                        </Text>
                        {s.lastActive !== 'Đang hoạt động' && (
                          <Pressable
                            onPress={() => {
                              setActiveSessions(prev =>
                                prev.filter(x => x.id !== s.id)
                              )
                              Alert.alert(
                                'Bảo mật',
                                'Đã thu hồi phiên kết nối từ xa.'
                              )
                            }}
                          >
                            <Text className="text-[9px] text-danger font-bold uppercase">
                              Revoke
                            </Text>
                          </Pressable>
                        )}
                      </View>
                    </View>
                  ))}
                </View>
              </View>

              {/* Notification Toggles */}
              <View className="bg-white border border-border rounded-2xl p-4 gap-3">
                <Text className="font-display font-bold text-xs text-fg">
                  Thông báo biến động đa kênh
                </Text>

                <View className="gap-2">
                  <View className="flex-row justify-between items-center py-1">
                    <Text className="font-semibold text-xs text-fg">
                      Thông báo qua Email
                    </Text>
                    <Pressable
                      onPress={() =>
                        setNotifChannels({
                          ...notifChannels,
                          email: !notifChannels.email,
                        })
                      }
                      className={`h-5 w-9 rounded-full p-0.5 ${notifChannels.email ? 'bg-primary items-end' : 'bg-border items-start'}`}
                    >
                      <View className="h-4 w-4 bg-white rounded-full shadow-sm" />
                    </Pressable>
                  </View>

                  <View className="flex-row justify-between items-center py-1">
                    <Text className="font-semibold text-xs text-fg">
                      Thông báo qua SMS
                    </Text>
                    <Pressable
                      onPress={() =>
                        setNotifChannels({
                          ...notifChannels,
                          sms: !notifChannels.sms,
                        })
                      }
                      className={`h-5 w-9 rounded-full p-0.5 ${notifChannels.sms ? 'bg-primary items-end' : 'bg-border items-start'}`}
                    >
                      <View className="h-4 w-4 bg-white rounded-full shadow-sm" />
                    </Pressable>
                  </View>

                  <View className="flex-row justify-between items-center py-1">
                    <Text className="font-semibold text-xs text-fg">
                      Kênh Telegram Bot
                    </Text>
                    <Pressable
                      onPress={() =>
                        setNotifChannels({
                          ...notifChannels,
                          telegram: !notifChannels.telegram,
                        })
                      }
                      className={`h-5 w-9 rounded-full p-0.5 ${notifChannels.telegram ? 'bg-primary items-end' : 'bg-border items-start'}`}
                    >
                      <View className="h-4 w-4 bg-white rounded-full shadow-sm" />
                    </Pressable>
                  </View>

                  <View className="flex-row justify-between items-center py-1">
                    <Text className="font-semibold text-xs text-fg">
                      Kênh Zalo OA
                    </Text>
                    <Pressable
                      onPress={() =>
                        setNotifChannels({
                          ...notifChannels,
                          zalo: !notifChannels.zalo,
                        })
                      }
                      className={`h-5 w-9 rounded-full p-0.5 ${notifChannels.zalo ? 'bg-primary items-end' : 'bg-border items-start'}`}
                    >
                      <View className="h-4 w-4 bg-white rounded-full shadow-sm" />
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* Logout Button */}
          <Button variant="danger" className="mt-4" onPress={handleSignOut}>
            Đăng xuất tài khoản
          </Button>
        </View>
      </ScrollView>

      {/* MODAL 1: LANDLORD PROPERTY SELECTOR */}
      <Modal visible={showPropertyModal} animationType="slide" transparent>
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-surface rounded-t-3xl p-5 gap-4 h-[40%]">
            <View className="flex-row justify-between items-center border-b border-border pb-3">
              <Text className="font-display font-bold text-sm text-fg">
                Danh sách căn hộ cho thuê
              </Text>
              <Pressable onPress={() => setShowPropertyModal(false)}>
                <Ionicons name="close" size={20} color="#2B211E" />
              </Pressable>
            </View>

            <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
              <View className="gap-2.5">
                {properties.map(p => (
                  <Pressable
                    key={p.id}
                    onPress={() => handlePropertyChange(p.id)}
                    className={`p-3.5 rounded-xl border flex-row justify-between items-center ${
                      activePropertyId === p.id
                        ? 'border-primary bg-primary-soft/40'
                        : 'border-border bg-surface'
                    }`}
                  >
                    <View className="flex-1 pr-2">
                      <Text className="font-semibold text-xs text-fg">
                        {p.name}
                      </Text>
                      <Text className="text-[10px] text-muted mt-0.5">
                        Mã hợp đồng: {p.code}
                      </Text>
                    </View>
                    <Badge
                      variant={
                        p.status === 'Đang thuê'
                          ? 'success'
                          : p.status === 'Đang chờ cọc'
                            ? 'warning'
                            : 'muted'
                      }
                    >
                      {p.status}
                    </Badge>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODAL 2: CONTRACT VIEW PREVIEW */}
      <Modal visible={showContractModal} animationType="slide" transparent>
        <View className="flex-1 bg-black/60 justify-end">
          <View className="bg-surface rounded-t-3xl p-5 gap-4 h-[80%]">
            <View className="flex-row justify-between items-center border-b border-border pb-3">
              <View className="flex-1 pr-2">
                <Text className="font-display font-bold text-sm text-fg">
                  {contractViewOnly ? 'Hợp đồng đã ký' : 'Hợp đồng điện tử'}
                </Text>
                <Text className="text-[9px] text-muted">
                  Mã số:{' '}
                  {role === 'tenant' ? 'CTR-2026-0048' : activeProperty.code}
                </Text>
              </View>
              <Pressable onPress={() => setShowContractModal(false)}>
                <Ionicons name="close" size={20} color="#2B211E" />
              </Pressable>
            </View>

            {contractViewOnly && (
              <View className="bg-success-soft border border-success/20 rounded-xl p-2.5 flex-row items-center gap-2">
                <Ionicons name="checkmark-circle" size={16} color="#6B8E4E" />
                <View className="flex-1">
                  <Text className="font-bold text-[9px] text-success">
                    Hợp đồng đã được ký số bởi cả hai bên
                  </Text>
                  <Text className="text-[8px] text-muted leading-3">
                    Chứng chỉ Fabric CA X.509 • Đã đồng thuận & ghi vào sổ cái
                    bất biến
                  </Text>
                </View>
              </View>
            )}

            <ScrollView
              className="flex-1 bg-surface-muted/30 border border-border rounded-xl p-3.5 gap-3"
              showsVerticalScrollIndicator
            >
              <Text className="font-bold text-center text-xs">
                CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
              </Text>
              <Text className="font-bold text-center text-[10px] -mt-2.5">
                Độc lập - Tự do - Hạnh phúc
              </Text>
              <View className="h-px bg-border/60 my-1" />

              <Text className="font-bold text-center text-xs">
                HỢP ĐỒNG THUÊ CĂN HỘ CHUNG CƯ
              </Text>

              <Text className="font-bold text-[10px] mt-2 uppercase">
                BÊN CHO THUÊ (BÊN A): LÊ HOÀNG MINH
              </Text>
              <Text className="text-[10px] text-muted">
                Số CCCD: 012093005678 - Nơi cấp: Cục Cảnh sát Quản lý Hành chính
                về Trật tự Xã hội
              </Text>
              <Text className="text-[10px] text-muted">
                Địa chỉ thường trú: 100 Nguyễn Hữu Cảnh, Phường 22, Bình Thạnh,
                TP.HCM
              </Text>

              <Text className="font-bold text-[10px] mt-2 uppercase">
                BÊN THUÊ (BÊN B): NGUYỄN VĂN A
              </Text>
              <Text className="text-[10px] text-muted">
                Số CCCD: 038096001234 - Nơi cấp: Cục Cảnh sát Quản lý Hành chính
                về Trật tự Xã hội
              </Text>
              <Text className="text-[10px] text-muted">
                Địa chỉ thường trú: 720A Điện Biên Phủ, Phường 22, Bình Thạnh,
                TP.HCM
              </Text>

              <Text className="font-bold text-[10px] mt-2">
                ĐIỀU 1: ĐỐI TƯỢNG HỢP ĐỒNG
              </Text>
              <Text className="text-[10px] text-muted leading-4">
                Bên A đồng ý cho Bên B thuê căn hộ chung cư tọa lạc tại:{' '}
                {role === 'tenant'
                  ? 'Vinhomes Central Park - Căn hộ #102'
                  : activeProperty.name}
                . Diện tích sử dụng: 75 m² bao gồm 2 phòng ngủ đầy đủ nội thất
                cơ bản.
              </Text>

              <Text className="font-bold text-[10px] mt-2">
                ĐIỀU 2: THỜI HẠN VÀ GIÁ THUÊ
              </Text>
              <Text className="text-[10px] text-muted leading-4">
                2.1 Thời hạn thuê là 12 tháng, bắt đầu từ ngày 15/06/2026 đến
                ngày 15/06/2027.
              </Text>
              <Text className="text-[10px] text-muted leading-4">
                2.2 Giá thuê căn hộ cố định trong suốt thời gian hợp đồng là:{' '}
                {role === 'tenant'
                  ? '18.000.000đ'
                  : activeProperty.price.toLocaleString() + 'đ'}
                /tháng.
              </Text>
              <Text className="text-[10px] text-muted leading-4">
                2.3 Tiền đặt cọc bảo đảm là:{' '}
                {role === 'tenant'
                  ? '18.000.000đ'
                  : activeProperty.price.toLocaleString() + 'đ'}
                , khoản tiền này được khóa ký quỹ bảo chứng tại ngân hàng đối
                tác (Techcombank/TPBank) dưới sự giám sát của sổ cái Hyperledger
                Fabric.
              </Text>

              <Text className="font-bold text-[10px] mt-2">
                ĐIỀU 3: QUYỀN VÀ NGHĨA VỤ CỦA CÁC BÊN
              </Text>
              <Text className="text-[10px] text-muted leading-4">
                3.1 Bên A có trách nhiệm bàn giao căn hộ và trang thiết bị đúng
                hiện trạng thỏa thuận, hỗ trợ khai báo tạm trú và sửa chữa các
                sự cố lỗi khách quan lớn.
              </Text>
              <Text className="text-[10px] text-muted leading-4">
                3.2 Bên B phải thanh toán tiền nhà đúng hạn (trước ngày 5 hàng
                tháng), giữ gìn tài sản chung, không được tự ý sửa đổi kiến trúc
                khi chưa có sự đồng ý bằng văn bản của Bên A.
              </Text>

              <Text className="font-bold text-[10px] mt-2">
                ĐIỀU 4: PHƯƠNG THỨC GIẢI QUYẾT TRANH CHẤP
              </Text>
              <Text className="text-[10px] text-muted leading-4">
                Mọi tranh chấp phát sinh sẽ được ưu tiên giải quyết thông qua
                thương lượng. Trong trường hợp không thể thỏa thuận, dữ liệu
                hành trình băm mã hóa trên Sổ cái Ledger của hệ thống
                TH-PropTech sẽ được sử dụng làm bằng chứng số đối chiếu pháp lý.
              </Text>

              {contractViewOnly && (
                <View className="border-t border-border/60 pt-3 mt-3 gap-2">
                  <Text className="font-bold text-center text-[10px]">
                    CHỮ KÝ SỐ CÁC BÊN
                  </Text>
                  <View className="flex-row gap-2">
                    <View className="flex-1 border border-success/20 bg-success-soft/20 rounded-lg p-2 gap-1">
                      <Text className="font-bold text-[9px] text-center">
                        BÊN CHO THUÊ (A)
                      </Text>
                      <Text className="text-[10px] font-bold text-primary text-center italic">
                        Lê Hoàng Minh
                      </Text>
                      <Text className="text-[7px] text-muted text-center font-mono">
                        org1.landlord.le_hoang_minh
                      </Text>
                      <View className="flex-row items-center justify-center gap-0.5">
                        <Ionicons
                          name="checkmark-circle"
                          size={9}
                          color="#6B8E4E"
                        />
                        <Text className="text-[8px] text-success font-bold">
                          Đã ký X.509
                        </Text>
                      </View>
                    </View>
                    <View className="flex-1 border border-success/20 bg-success-soft/20 rounded-lg p-2 gap-1">
                      <Text className="font-bold text-[9px] text-center">
                        BÊN THUÊ (B)
                      </Text>
                      <Text className="text-[10px] font-bold text-primary text-center italic">
                        Nguyễn Văn A
                      </Text>
                      <Text className="text-[7px] text-muted text-center font-mono">
                        org1.tenant.nguyen_van_a
                      </Text>
                      <View className="flex-row items-center justify-center gap-0.5">
                        <Ionicons
                          name="checkmark-circle"
                          size={9}
                          color="#6B8E4E"
                        />
                        <Text className="text-[8px] text-success font-bold">
                          Đã ký X.509
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
              )}
            </ScrollView>

            {contractViewOnly ? (
              <View className="flex-row gap-3">
                <Pressable
                  onPress={() => {
                    Alert.alert(
                      'Thành công',
                      'Đã tải file hợp đồng PDF về máy điện thoại.'
                    )
                  }}
                  className="bg-surface border border-border rounded-xl py-2.5 flex-1 items-center flex-row justify-center gap-1"
                >
                  <Ionicons name="download-outline" size={14} color="#2B211E" />
                  <Text className="font-bold text-xs text-fg">
                    Tải xuống PDF
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setShowContractModal(false)}
                  className="bg-primary rounded-xl py-2.5 flex-1 items-center"
                >
                  <Text className="font-bold text-xs text-white">Đóng lại</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <View className="bg-primary-soft/40 border border-primary/20 p-2.5 rounded-xl gap-1">
                  <Text className="font-bold text-[9px] text-primary uppercase">
                    Xác thực mật mã Fabric CA
                  </Text>
                  <Text className="text-[9px] text-muted leading-3">
                    Ký số bằng chứng chỉ X.509 sẽ tiến hành mã hóa thông tin hợp
                    đồng neo lên sổ cái Hyperledger Fabric (proptech-channel).
                  </Text>
                </View>

                <View className="flex-row gap-3">
                  <Pressable
                    onPress={() => setShowContractModal(false)}
                    className="bg-surface-muted border border-border rounded-xl py-2.5 flex-1 items-center"
                  >
                    <Text className="font-bold text-xs text-fg">Đóng lại</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setShowContractModal(false)
                      handleSignContract()
                    }}
                    className="bg-primary rounded-xl py-2.5 flex-1 items-center"
                  >
                    <Text className="font-bold text-xs text-white">
                      Ký số Fabric
                    </Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* MODAL 3: HANDOVER MANAGEMENT ACTION */}
      <Modal visible={showHandoverModal} animationType="slide" transparent>
        <View className="flex-1 bg-black/60 justify-end">
          <View className="bg-surface rounded-t-3xl p-5 gap-4 h-[75%]">
            <View className="flex-row justify-between items-center border-b border-border pb-3">
              <Text className="font-display font-bold text-sm text-fg">
                Nghiệm thu bàn giao căn hộ
              </Text>
              <Pressable onPress={() => setShowHandoverModal(false)}>
                <Ionicons name="close" size={20} color="#2B211E" />
              </Pressable>
            </View>

            <ScrollView
              className="flex-1 gap-3"
              showsVerticalScrollIndicator={false}
            >
              {/* Check 1 */}
              <View className="flex-row justify-between items-center py-2.5 border-b border-border/50">
                <View className="flex-1">
                  <Text className="font-semibold text-xs text-fg">
                    1. Phòng khách (Sofa, điều hòa)
                  </Text>
                  <Text className="text-[9px] text-muted mt-0.5">
                    Tình trạng trang thiết bị chung
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    setHandoverChecks({ ...handoverChecks, livingRoom: 'good' })
                  }
                  className={`px-3 py-1.5 rounded-lg border ${
                    handoverChecks.livingRoom === 'good'
                      ? 'bg-success border-success'
                      : 'border-border bg-surface'
                  }`}
                >
                  <Text
                    className={`font-bold text-[9px] ${handoverChecks.livingRoom === 'good' ? 'text-white' : 'text-fg'}`}
                  >
                    Tốt
                  </Text>
                </Pressable>
              </View>

              {/* Check 2 */}
              <View className="flex-row justify-between items-center py-2.5 border-b border-border/50">
                <View className="flex-1">
                  <Text className="font-semibold text-xs text-fg">
                    2. Phòng ngủ (Giường, rèm)
                  </Text>
                  <Text className="text-[9px] text-muted mt-0.5">
                    Tình trạng nệm và giường tủ
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    setHandoverChecks({ ...handoverChecks, bedroom: 'good' })
                  }
                  className={`px-3 py-1.5 rounded-lg border ${
                    handoverChecks.bedroom === 'good'
                      ? 'bg-success border-success'
                      : 'border-border bg-surface'
                  }`}
                >
                  <Text
                    className={`font-bold text-[9px] ${handoverChecks.bedroom === 'good' ? 'text-white' : 'text-fg'}`}
                  >
                    Tốt
                  </Text>
                </Pressable>
              </View>

              {/* Check 3 */}
              <View className="flex-row justify-between items-center py-2.5 border-b border-border/50">
                <View className="flex-1">
                  <Text className="font-semibold text-xs text-fg">
                    3. Phòng bếp (Tủ lạnh, bếp từ)
                  </Text>
                  <Text className="text-[9px] text-muted mt-0.5">
                    Nội thất bếp ga, nước chậu rửa
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    setHandoverChecks({ ...handoverChecks, kitchen: 'good' })
                  }
                  className={`px-3 py-1.5 rounded-lg border ${
                    handoverChecks.kitchen === 'good'
                      ? 'bg-success border-success'
                      : 'border-border bg-surface'
                  }`}
                >
                  <Text
                    className={`font-bold text-[9px] ${handoverChecks.kitchen === 'good' ? 'text-white' : 'text-fg'}`}
                  >
                    Tốt
                  </Text>
                </Pressable>
              </View>

              {/* Check 4 */}
              <View className="flex-row justify-between items-center py-2.5 border-b border-border/50">
                <View className="flex-1">
                  <Text className="font-semibold text-xs text-fg">
                    4. Nhà vệ sinh (Bình nước nóng)
                  </Text>
                  <Text className="text-[9px] text-muted mt-0.5">
                    Vòi hoa sen, chậu rửa vệ sinh
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    setHandoverChecks({ ...handoverChecks, bathroom: 'good' })
                  }
                  className={`px-3 py-1.5 rounded-lg border ${
                    handoverChecks.bathroom === 'good'
                      ? 'bg-success border-success'
                      : 'border-border bg-surface'
                  }`}
                >
                  <Text
                    className={`font-bold text-[9px] ${handoverChecks.bathroom === 'good' ? 'text-white' : 'text-fg'}`}
                  >
                    Tốt
                  </Text>
                </Pressable>
              </View>
            </ScrollView>

            <View className="bg-success-soft border border-success/20 p-2.5 rounded-xl">
              <Text className="font-bold text-[9px] text-success leading-4">
                Bằng việc ký số, bạn xác nhận phòng trống đúng trạng thái cam
                kết. Biên bản được băm ghi blockchain.
              </Text>
            </View>

            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setShowHandoverModal(false)}
                className="bg-surface-muted border border-border rounded-xl py-2.5 flex-1 items-center"
              >
                <Text className="font-bold text-xs text-fg">Hủy</Text>
              </Pressable>
              <Pressable
                onPress={handleConfirmHandover}
                className="bg-primary rounded-xl py-2.5 flex-1 items-center"
              >
                <Text className="font-bold text-xs text-white">
                  Ký & Nhận phòng
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL 4: HANDOVER ARCHIVE RETROSPECTIVE PREVIEW */}
      <Modal
        visible={showHandoverArchiveModal}
        animationType="slide"
        transparent
      >
        <View className="flex-1 bg-black/60 justify-end">
          <View className="bg-surface rounded-t-3xl p-5 gap-4 h-[65%]">
            <View className="flex-row justify-between items-center border-b border-border pb-3">
              <View className="flex-1 pr-2">
                <Text className="font-display font-bold text-sm text-fg">
                  Biên bản bàn giao đã ký số
                </Text>
                <Text className="text-[9px] text-muted">
                  Hợp đồng:{' '}
                  {role === 'tenant' ? 'CTR-2026-0048' : activeProperty.code}
                </Text>
              </View>
              <Pressable onPress={() => setShowHandoverArchiveModal(false)}>
                <Ionicons name="close" size={20} color="#2B211E" />
              </Pressable>
            </View>

            <ScrollView
              className="flex-1 gap-2.5"
              showsVerticalScrollIndicator={false}
            >
              <View className="border border-border rounded-xl p-3 bg-surface-muted/30 gap-1.5">
                <Text
                  className="font-mono text-[8px] text-primary truncate"
                  numberOfLines={1}
                >
                  TXID:
                  5c9f9a9213cd990112d430a0be1c99f1a2098bcfd8e9f0a1b2c3d4e5f6g7h8i
                </Text>
                <Text className="text-[9px] text-muted leading-3.5">
                  Đã băm mã hóa đồng xác nhận chữ ký số Fabric X.509 an toàn vào
                  lúc 10/06/2026 17:30 của cả 2 bên.
                </Text>
              </View>

              <View className="divide-y divide-border/60 border border-border rounded-xl overflow-hidden bg-surface">
                <View className="flex-row justify-between p-3">
                  <Text className="font-semibold text-xs text-fg">
                    1. Phòng khách (Sofa, điều hòa)
                  </Text>
                  <Badge variant="success">Tốt</Badge>
                </View>
                <View className="flex-row justify-between p-3">
                  <Text className="font-semibold text-xs text-fg">
                    2. Phòng ngủ (Giường, rèm)
                  </Text>
                  <Badge variant="success">Tốt</Badge>
                </View>
                <View className="flex-row justify-between p-3">
                  <Text className="font-semibold text-xs text-fg">
                    3. Phòng bếp (Bếp, tủ lạnh)
                  </Text>
                  <Badge variant="success">Tốt</Badge>
                </View>
                <View className="flex-row justify-between p-3">
                  <Text className="font-semibold text-xs text-fg">
                    4. Nhà vệ sinh (Bình nước nóng)
                  </Text>
                  <Badge variant="success">Tốt</Badge>
                </View>
              </View>
            </ScrollView>

            <Pressable
              onPress={() => setShowHandoverArchiveModal(false)}
              className="bg-primary rounded-xl py-3 items-center active:opacity-90"
            >
              <Text className="font-bold text-xs text-white">
                Đóng biên bản
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </Screen>
  )
}
