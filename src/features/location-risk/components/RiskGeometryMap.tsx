import MapView, { Marker, Polygon, Polyline } from 'react-native-maps'
import { Text, View } from 'react-native'
import { themeColors } from '@/shared/config/theme'
import type { MobileRiskLayer } from '../api/location-risk-api'

interface Coordinate {
  latitude: number
  longitude: number
}

interface GeometryCollection {
  points: Coordinate[]
  polygons: Coordinate[][]
  lines: Coordinate[][]
}

export function RiskGeometryMap({
  layers,
}: {
  layers: MobileRiskLayer[]
}): React.ReactElement | null {
  const geometry = layers.reduce<GeometryCollection>(
    (result, layer) => mergeGeometry(result, extractGeometry(layer.geoJson)),
    { points: [], polygons: [], lines: [] }
  )
  const coordinates = [
    ...geometry.points,
    ...geometry.polygons.flatMap(polygon => polygon),
    ...geometry.lines.flatMap(line => line),
  ]
  if (coordinates.length === 0) {
    return layers.some(layer => layer.geoJson !== null) ? (
      <View className="rounded-xl border border-border bg-surface-muted p-4">
        <Text className="text-xs text-muted">
          Nguồn GeoJSON hiện không có hình học điểm, đường hoặc vùng hợp lệ.
        </Text>
      </View>
    ) : null
  }

  const latitudes = coordinates.map(item => item.latitude)
  const longitudes = coordinates.map(item => item.longitude)
  const minLatitude = Math.min(...latitudes)
  const maxLatitude = Math.max(...latitudes)
  const minLongitude = Math.min(...longitudes)
  const maxLongitude = Math.max(...longitudes)

  return (
    <View className="h-64 overflow-hidden rounded-2xl border border-border">
      <MapView
        style={{ flex: 1 }}
        initialRegion={{
          latitude: (minLatitude + maxLatitude) / 2,
          longitude: (minLongitude + maxLongitude) / 2,
          latitudeDelta: Math.max(0.01, (maxLatitude - minLatitude) * 1.4),
          longitudeDelta: Math.max(0.01, (maxLongitude - minLongitude) * 1.4),
        }}
        accessibilityLabel="Bản đồ các lớp rủi ro có dữ liệu hình học"
      >
        {geometry.polygons.map((polygon, index) => (
          <Polygon
            key={`risk-polygon-${index}`}
            coordinates={polygon}
            strokeColor={themeColors.danger}
            fillColor={themeColors.primary}
            strokeWidth={2}
          />
        ))}
        {geometry.points.map((point, index) => (
          <Marker key={`risk-point-${index}`} coordinate={point} />
        ))}
        {geometry.lines.map((line, index) => (
          <Polyline
            key={`risk-line-${index}`}
            coordinates={line}
            strokeColor={themeColors.danger}
            strokeWidth={2}
          />
        ))}
      </MapView>
    </View>
  )
}

function mergeGeometry(
  left: GeometryCollection,
  right: GeometryCollection
): GeometryCollection {
  return {
    points: [...left.points, ...right.points],
    polygons: [...left.polygons, ...right.polygons],
    lines: [...left.lines, ...right.lines],
  }
}

function extractGeometry(value: unknown): GeometryCollection {
  if (!isRecord(value)) return { points: [], polygons: [], lines: [] }
  if (value.type === 'FeatureCollection' && Array.isArray(value.features)) {
    return value.features.reduce<GeometryCollection>(
      (result, feature) => mergeGeometry(result, extractGeometry(feature)),
      { points: [], polygons: [], lines: [] }
    )
  }
  if (value.type === 'Feature') return extractGeometry(value.geometry)
  if (value.type === 'Point') {
    const point = toCoordinate(value.coordinates)
    return { points: point ? [point] : [], polygons: [], lines: [] }
  }
  if (value.type === 'MultiPoint' && Array.isArray(value.coordinates)) {
    return {
      points: value.coordinates.map(toCoordinate).filter(isCoordinate),
      polygons: [],
      lines: [],
    }
  }
  if (value.type === 'LineString') {
    const line = toPolygon(value.coordinates)
    return { points: [], polygons: [], lines: line.length >= 2 ? [line] : [] }
  }
  if (value.type === 'MultiLineString' && Array.isArray(value.coordinates)) {
    return {
      points: [],
      polygons: [],
      lines: value.coordinates.map(toPolygon).filter(line => line.length >= 2),
    }
  }
  if (value.type === 'Polygon' && Array.isArray(value.coordinates)) {
    const polygon = toPolygon(value.coordinates[0])
    return {
      points: [],
      polygons: polygon.length >= 3 ? [polygon] : [],
      lines: [],
    }
  }
  if (value.type === 'MultiPolygon' && Array.isArray(value.coordinates)) {
    const polygons = value.coordinates
      .map(polygon => (Array.isArray(polygon) ? toPolygon(polygon[0]) : []))
      .filter(polygon => polygon.length >= 3)
    return { points: [], polygons, lines: [] }
  }
  if (value.type === 'GeometryCollection' && Array.isArray(value.geometries)) {
    return value.geometries.reduce<GeometryCollection>(
      (result, geometry) => mergeGeometry(result, extractGeometry(geometry)),
      { points: [], polygons: [], lines: [] }
    )
  }
  return { points: [], polygons: [], lines: [] }
}

function toPolygon(value: unknown): Coordinate[] {
  return Array.isArray(value)
    ? value.map(toCoordinate).filter(isCoordinate)
    : []
}

function toCoordinate(value: unknown): Coordinate | null {
  if (
    !Array.isArray(value) ||
    typeof value[0] !== 'number' ||
    typeof value[1] !== 'number' ||
    !Number.isFinite(value[0]) ||
    !Number.isFinite(value[1]) ||
    value[0] < -180 ||
    value[0] > 180 ||
    value[1] < -90 ||
    value[1] > 90
  ) {
    return null
  }
  return { longitude: value[0], latitude: value[1] }
}

function isCoordinate(value: Coordinate | null): value is Coordinate {
  return value !== null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
