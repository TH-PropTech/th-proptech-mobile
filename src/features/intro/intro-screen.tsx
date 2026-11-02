import { useEffect } from 'react'
import {
  AccessibilityInfo,
  Image,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
} from 'react-native'
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated'
import Svg, { Circle, Defs, Line, RadialGradient, Stop } from 'react-native-svg'

const LOGO = require('../../../public/logo.png')
const BRAND = '#F26A21'
const BACKGROUND = '#0B1220'
const NODE_COUNT = 18
const LINK_DISTANCE = 1.05
const STEP_SECONDS = 0.34
const FADE_SECONDS = 0.45
const PERSPECTIVE = 3.4

interface Point {
  x: number
  y: number
  z: number
}

interface GraphNode extends Point {
  activation: number
  neighbours: GraphNode[]
}

interface Graph {
  nodes: GraphNode[]
  edges: [GraphNode, GraphNode][]
  lastActivation: number
}

function buildGraph(): Graph {
  // Fibonacci sphere keeps the nodes evenly spread in 3D.
  const golden = Math.PI * (3 - Math.sqrt(5))
  const nodes: GraphNode[] = Array.from({ length: NODE_COUNT }, (_, i) => {
    const y = 1 - (i / (NODE_COUNT - 1)) * 2
    const ring = Math.sqrt(1 - y * y)
    return {
      x: Math.cos(golden * i) * ring,
      y,
      z: Math.sin(golden * i) * ring,
      activation: Number.POSITIVE_INFINITY,
      neighbours: [],
    }
  })

  const edges: [GraphNode, GraphNode][] = []
  nodes.forEach((a, i) => {
    nodes.slice(i + 1).forEach(b => {
      if (Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < LINK_DISTANCE) {
        edges.push([a, b])
        a.neighbours.push(b)
        b.neighbours.push(a)
      }
    })
  })

  // Light travels along the links: breadth-first from the first node.
  const root = nodes[0]
  const queue: GraphNode[] = []
  if (root) {
    root.activation = 0.3
    queue.push(root)
  }
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head]
    if (!current) break
    for (const next of current.neighbours) {
      if (next.activation === Number.POSITIVE_INFINITY) {
        next.activation = current.activation + STEP_SECONDS
        queue.push(next)
      }
    }
  }
  nodes.forEach(node => {
    if (!Number.isFinite(node.activation)) node.activation = 0.3
  })
  return {
    nodes,
    edges,
    lastActivation: Math.max(...nodes.map(node => node.activation)),
  }
}

const GRAPH = buildGraph()
const LOGO_START = GRAPH.lastActivation + 0.5
const EXIT_START = LOGO_START + 1.5
const TOTAL_SECONDS = EXIT_START + FADE_SECONDS

const AnimatedCircle = Animated.createAnimatedComponent(Circle)
const AnimatedLine = Animated.createAnimatedComponent(Line)

interface Layout {
  cx: number
  cy: number
  radius: number
}

// Everything below runs on the UI thread: rotate around Y, tilt around X,
// then perspective-project, so JS never re-renders per frame.
function project(
  point: Point,
  time: number,
  layout: Layout
): { px: number; py: number; scale: number; depth: number } {
  'worklet'
  const yaw = time * 0.55
  const pitch = 0.4
  const x1 = point.x * Math.cos(yaw) + point.z * Math.sin(yaw)
  const z1 = -point.x * Math.sin(yaw) + point.z * Math.cos(yaw)
  const y2 = point.y * Math.cos(pitch) - z1 * Math.sin(pitch)
  const z2 = point.y * Math.sin(pitch) + z1 * Math.cos(pitch)
  const scale = PERSPECTIVE / (PERSPECTIVE - z2)
  return {
    px: layout.cx + x1 * layout.radius * scale,
    py: layout.cy + y2 * layout.radius * scale,
    scale,
    depth: Math.min(1, Math.max(0, (z2 + 1) / 2)),
  }
}

function litAt(time: number, activation: number): number {
  'worklet'
  return Math.min(1, Math.max(0, (time - activation) / 0.4))
}

function dimAt(time: number): number {
  'worklet'
  return 1 - Math.min(1, Math.max(0, (time - LOGO_START) / 0.6)) * 0.55
}

interface NodeViewProps {
  point: Point
  activation: number
  layout: Layout
  time: SharedValue<number>
}

function NodeView({
  point,
  activation,
  layout,
  time,
}: NodeViewProps): React.ReactElement {
  const haloProps = useAnimatedProps(() => {
    const p = project(point, time.value, layout)
    const lit = litAt(time.value, activation)
    return {
      cx: p.px,
      cy: p.py,
      r: (2.5 + lit * 3.5) * p.scale * 5,
      opacity: lit * 0.55 * dimAt(time.value),
    }
  })
  const coreProps = useAnimatedProps(() => {
    const p = project(point, time.value, layout)
    const lit = litAt(time.value, activation)
    return {
      cx: p.px,
      cy: p.py,
      r: (2.5 + lit * 3.5) * p.scale,
      fill: interpolateColor(lit, [0, 1], ['#4A5A78', '#FFD2B3']),
      opacity: (0.3 + lit * (0.4 + p.depth * 0.3)) * dimAt(time.value),
    }
  })
  return (
    <>
      <AnimatedCircle fill="url(#halo)" animatedProps={haloProps} />
      <AnimatedCircle animatedProps={coreProps} />
    </>
  )
}

interface EdgeViewProps {
  from: Point
  to: Point
  fromActivation: number
  toActivation: number
  layout: Layout
  time: SharedValue<number>
}

function EdgeView({
  from,
  to,
  fromActivation,
  toActivation,
  layout,
  time,
}: EdgeViewProps): React.ReactElement {
  const props = useAnimatedProps(() => {
    const a = project(from, time.value, layout)
    const b = project(to, time.value, layout)
    const lit = Math.min(
      litAt(time.value, fromActivation),
      litAt(time.value, toActivation)
    )
    const depth = (a.depth + b.depth) / 2
    return {
      x1: a.px,
      y1: a.py,
      x2: b.px,
      y2: b.py,
      stroke: interpolateColor(lit, [0, 1], ['#4A5A78', BRAND]),
      strokeWidth: 1 + lit * 1.2,
      strokeOpacity: (0.1 + lit * (0.35 + depth * 0.5)) * dimAt(time.value),
    }
  })
  return <AnimatedLine animatedProps={props} />
}

interface IntroScreenProps {
  onDone: () => void
}

export function IntroScreen({ onDone }: IntroScreenProps): React.ReactElement {
  const { width, height } = useWindowDimensions()
  const time = useSharedValue(0)

  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    void AccessibilityInfo.isReduceMotionEnabled().then((reduced): void => {
      if (cancelled) return
      if (reduced) {
        onDone()
        return
      }
      time.value = withTiming(TOTAL_SECONDS, {
        duration: TOTAL_SECONDS * 1000,
        easing: Easing.linear,
      })
      timer = setTimeout(onDone, TOTAL_SECONDS * 1000)
    })
    return (): void => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [onDone, time])

  const layout: Layout = {
    cx: width / 2,
    cy: height * 0.4,
    radius: Math.min(width, height * 0.6) * 0.34,
  }

  const rootStyle = useAnimatedStyle(() => ({
    opacity:
      1 - Math.min(1, Math.max(0, (time.value - EXIT_START) / FADE_SECONDS)),
  }))
  const brandStyle = useAnimatedStyle(() => {
    const logoIn = Math.min(1, Math.max(0, (time.value - LOGO_START) / 0.6))
    return {
      opacity: logoIn,
      transform: [{ scale: 0.85 + logoIn * 0.15 }],
    }
  })

  return (
    <Animated.View style={[styles.root, rootStyle]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Bỏ qua phần giới thiệu"
        onPress={onDone}
        style={StyleSheet.absoluteFill}
      >
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={BRAND} stopOpacity="0.9" />
              <Stop offset="100%" stopColor={BRAND} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          {GRAPH.edges.map(([a, b], i) => (
            <EdgeView
              key={`e-${i}`}
              from={{ x: a.x, y: a.y, z: a.z }}
              to={{ x: b.x, y: b.y, z: b.z }}
              fromActivation={a.activation}
              toActivation={b.activation}
              layout={layout}
              time={time}
            />
          ))}
          {GRAPH.nodes.map((node, i) => (
            <NodeView
              key={`n-${i}`}
              point={{ x: node.x, y: node.y, z: node.z }}
              activation={node.activation}
              layout={layout}
              time={time}
            />
          ))}
        </Svg>
        <Animated.View
          pointerEvents="none"
          style={[styles.brand, { top: layout.cy - 60 }, brandStyle]}
        >
          <Image source={LOGO} style={styles.logo} resizeMode="contain" />
          <Text style={styles.title}>TH PropTech</Text>
          <Text style={styles.tagline}>Kết nối mọi tổ ấm</Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: BACKGROUND,
  },
  brand: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  logo: { width: 84, height: 84, borderRadius: 42 },
  title: {
    marginTop: 12,
    color: '#FFFFFF',
    fontSize: 24,
    fontFamily: 'BeVietnamPro_700Bold',
  },
  tagline: {
    marginTop: 4,
    color: '#FFD2B3',
    fontSize: 14,
    fontFamily: 'BeVietnamPro_400Regular',
  },
})
