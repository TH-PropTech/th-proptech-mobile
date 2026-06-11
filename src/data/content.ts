export interface ProcessStep {
  id: string
  title: string
  description: string
  ledger: string
}

export interface VrRoom {
  id: 'living' | 'bedroom' | 'kitchen' | 'balcony'
  label: string
  image: string
  note: string
  hotspots: Array<{ x: number; y: number; label: string }>
}

export const processSteps: ProcessStep[] = [
  {
    id: '01',
    title: 'Đăng ký và tư vấn',
    description:
      'Lọc căn hộ phù hợp, hoàn thiện hồ sơ và xác minh danh tính KYC.',
    ledger: 'KYC_INIT_HASH',
  },
  {
    id: '02',
    title: 'Đặt lịch xem nhà',
    description:
      'Tham quan trực tiếp hoặc kiểm tra không gian từ xa bằng VR 360°.',
    ledger: 'TOUR_CONFIRM_0x7e3',
  },
  {
    id: '03',
    title: 'Đặt cọc minh bạch',
    description:
      'Biên nhận chuyển tiền được tạo mã băm và lưu vào nhật ký giao dịch.',
    ledger: 'TX_0x2d9a3b8e4f1',
  },
  {
    id: '04',
    title: 'Ký kết và thanh toán',
    description:
      'Điều khoản hợp đồng và hóa đơn hàng tháng được theo dõi tập trung.',
    ledger: 'CONTRACT_SIGNED_0x8f',
  },
]

export const vrRooms: VrRoom[] = [
  {
    id: 'living',
    label: 'Phòng khách',
    image:
      'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=90',
    note: 'Không gian mở, đón sáng tự nhiên và nhìn về công viên.',
    hotspots: [
      { x: 28, y: 62, label: 'Sofa da cao cấp' },
      { x: 72, y: 42, label: 'Hệ giải trí thông minh' },
    ],
  },
  {
    id: 'bedroom',
    label: 'Phòng ngủ',
    image:
      'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1400&q=90',
    note: 'Phòng ngủ chính có tủ âm tường và rèm hai lớp.',
    hotspots: [
      { x: 48, y: 60, label: 'Giường king size' },
      { x: 78, y: 34, label: 'Tủ quần áo âm tường' },
    ],
  },
  {
    id: 'kitchen',
    label: 'Nhà bếp',
    image:
      'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1400&q=90',
    note: 'Bếp chữ L, thiết bị âm và mặt đá dễ vệ sinh.',
    hotspots: [
      { x: 30, y: 38, label: 'Tủ bếp chống ẩm' },
      { x: 66, y: 63, label: 'Bếp từ âm' },
    ],
  },
  {
    id: 'balcony',
    label: 'Ban công',
    image:
      'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1400&q=90',
    note: 'Ban công Đông Nam thoáng, phù hợp bố trí góc xanh.',
    hotspots: [
      { x: 50, y: 30, label: 'Tầm nhìn Landmark 81' },
      { x: 24, y: 72, label: 'Góc cây xanh' },
    ],
  },
]
