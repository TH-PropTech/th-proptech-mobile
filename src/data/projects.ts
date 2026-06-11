import type { ProjectDetail } from '@/domain/types'

export const projects: ProjectDetail[] = [
  {
    id: 'proj-1',
    title: 'Vinhomes Central Park',
    developer: 'Vingroup',
    location: 'Bình Thạnh, TP.HCM',
    scale: '18 tòa, hơn 10.000 căn hộ',
    priceRange: '15 - 45 triệu/tháng',
    status: 'Đang vận hành',
    description:
      'Khu đô thị ven sông với công viên 14 ha, Landmark 81 và hệ tiện ích hoàn chỉnh.',
    image:
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=85',
    features: [
      { label: 'Pháp lý', value: 'Sổ hồng sở hữu lâu dài' },
      { label: 'Bàn giao', value: 'Nội thất cơ bản cao cấp' },
      { label: 'Mật độ xây dựng', value: '16%' },
    ],
    amenities: [
      'Công viên ven sông 14 ha',
      'Hồ bơi ngoài trời',
      'Bệnh viện Vinmec',
      'Trường học Vinschool',
      'Bến du thuyền',
    ],
    units: [
      {
        id: 'vin-101',
        name: '#VCP-P1-101',
        bedrooms: 1,
        area: 54,
        priceMonthly: 15,
        floor: 'Tầng 10',
        block: 'Park 1',
        view: 'Sông Sài Gòn',
      },
      {
        id: 'vin-102',
        name: '#VCP-P2-203',
        bedrooms: 2,
        area: 78,
        priceMonthly: 20,
        floor: 'Tầng 15',
        block: 'Park 2',
        view: 'Công viên nội khu',
      },
      {
        id: 'vin-103',
        name: '#VCP-L3-305',
        bedrooms: 3,
        area: 110,
        priceMonthly: 32,
        floor: 'Tầng 30',
        block: 'Landmark 3',
        view: 'Landmark 81 và sông',
      },
    ],
  },
  {
    id: 'proj-2',
    title: 'Masteri Thảo Điền',
    developer: 'Masterise Homes',
    location: 'Thảo Điền, TP.HCM',
    scale: '5 tòa, hơn 3.000 căn hộ',
    priceRange: '18 - 35 triệu/tháng',
    status: 'Đang vận hành',
    description:
      'Dự án cao cấp kết nối trực tiếp ga Metro An Phú và trung tâm thương mại.',
    image:
      'https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=1200&q=85',
    features: [
      { label: 'Pháp lý', value: 'Sổ hồng từng căn' },
      { label: 'Bàn giao', value: 'Hoàn thiện cao cấp' },
      { label: 'Mật độ xây dựng', value: '34%' },
    ],
    amenities: [
      'Vincom Mega Mall',
      'Hồ bơi cảnh quan',
      'Khu BBQ',
      'Sân thể thao',
      'Phòng gym',
    ],
    units: [
      {
        id: 'mas-201',
        name: '#MAS-T1-1205',
        bedrooms: 1,
        area: 50,
        priceMonthly: 18,
        floor: 'Tầng 12',
        block: 'Tòa T1',
        view: 'Xa Lộ Hà Nội',
      },
      {
        id: 'mas-202',
        name: '#MAS-T3-1802',
        bedrooms: 2,
        area: 72,
        priceMonthly: 24,
        floor: 'Tầng 18',
        block: 'Tòa T3',
        view: 'Khu biệt thự',
      },
    ],
  },
  {
    id: 'proj-3',
    title: 'Empire City Thủ Thiêm',
    developer: 'Keppel Land',
    location: 'Thủ Thiêm, TP.HCM',
    scale: '11 tòa, phân khu Linden',
    priceRange: '25 - 60 triệu/tháng',
    status: 'Đang bàn giao',
    description:
      'Khu phức hợp hạng sang tại bán đảo Thủ Thiêm với tầm nhìn trung tâm Quận 1.',
    image:
      'https://images.unsplash.com/photo-1487958449943-2429e8be8625?auto=format&fit=crop&w=1200&q=85',
    features: [
      { label: 'Pháp lý', value: 'Sở hữu lâu dài' },
      { label: 'Bàn giao', value: 'Nội thất nhập khẩu' },
      { label: 'Mật độ xây dựng', value: '22%' },
    ],
    amenities: [
      'Hồ bơi nước ấm',
      'Rạp phim ngoài trời',
      'Đường chạy ven sông',
      'Sảnh lounge',
    ],
    units: [
      {
        id: 'emp-301',
        name: '#EMP-LD-0504',
        bedrooms: 2,
        area: 93,
        priceMonthly: 30,
        floor: 'Tầng 5',
        block: 'Linden',
        view: 'Hồ bơi nội khu',
      },
      {
        id: 'emp-302',
        name: '#EMP-TL-1208',
        bedrooms: 3,
        area: 127,
        priceMonthly: 42,
        floor: 'Tầng 12',
        block: 'Tilia',
        view: 'Sông Sài Gòn',
      },
    ],
  },
]

export function getProjectById(id: string): ProjectDetail | undefined {
  return projects.find((project) => project.id === id)
}
