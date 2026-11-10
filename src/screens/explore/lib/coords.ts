export const getPropertyCoords = (
  propId: string
): { latitude: number; longitude: number } => {
  switch (propId) {
    case 'PROP-CAR-101': // Vinhomes Central Park
      return { latitude: 10.7951, longitude: 106.7218 }
    case 'PROP-CAR-102': // Masteri Thảo Điền
      return { latitude: 10.8015, longitude: 106.7525 }
    case 'PROP-CAR-103': // Sunrise City
      return { latitude: 10.741, longitude: 106.7011 }
    case 'PROP-CAR-104': // Discovery Complex
      return { latitude: 21.036, longitude: 105.7972 }
    case 'PROP-CAR-105': // Vinhomes Smart City
      return { latitude: 21.0093, longitude: 105.7423 }
    case 'PROP-CAR-106': // Khúc Thừa Dụ
      return { latitude: 21.0345, longitude: 105.795 }
    default:
      return { latitude: 10.7951, longitude: 106.7218 }
  }
}
