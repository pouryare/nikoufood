'use client'

import { Sparkles } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { CylinderGeometry, MathUtils, SphereGeometry, type Group, type Mesh } from 'three'
import { BUTTER_MATERIAL, createButterCurlGeometry, createButterPatGeometry, CURL_REST_ROTATION } from '@/three/butter'
import { StudioLights } from './StudioLights'

export type HeroButterVariant = 'curl' | 'pat'

export type HeroSceneProps = {
  /** Pointer position over the page, -1…1 on both axes. */
  pointer: RefObject<{ x: number; y: number }>
  /** How far the hero has been scrolled away, 0…1. */
  progress: RefObject<number>
  active: boolean
  lowPower?: boolean
  /** curl = today's spiral shaving; pat = the travelling pat as a 3D slab that hands off. */
  variant?: HeroButterVariant
  /** Continuous journey: the 3D pat shrinks fully away as the travelling SVG pat takes over from it. */
  takeover?: boolean
  /** Show the melted puddle under the butter (CMS switch, default hidden; drips still fall). */
  puddleShow?: boolean
  accentFrom?: string
  accentTo?: string
  onReady?: () => void
}

type Shared = Pick<HeroSceneProps, 'pointer' | 'progress' | 'lowPower' | 'onReady'>

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smooth01 = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

function Curl({ pointer, progress, lowPower, onReady }: Shared) {
  const group = useRef<Group>(null)
  const announced = useRef(false)
  const geometry = useMemo(
    () => createButterCurlGeometry(lowPower ? { segmentsU: 200, segmentsV: 84 } : undefined),
    [lowPower],
  )
  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame((state, delta) => {
    const g = group.current
    if (!g) return
    if (!announced.current) {
      announced.current = true
      onReady?.()
    }
    const t = state.clock.elapsedTime
    const dt = Math.min(delta, 0.05)
    const p = progress.current ?? 0
    const px = pointer.current?.x ?? 0
    const py = pointer.current?.y ?? 0
    const sway = Math.sin(t * 0.42) * 0.16
    g.rotation.x = MathUtils.damp(g.rotation.x, CURL_REST_ROTATION[0] - py * 0.3 + p * 0.6, 3.2, dt)
    g.rotation.y = MathUtils.damp(g.rotation.y, CURL_REST_ROTATION[1] + px * 0.55 + sway + p * 2.1, 3.2, dt)
    g.rotation.z = CURL_REST_ROTATION[2] + Math.sin(t * 0.45) * 0.035
    g.position.y = Math.sin(t * 0.8) * 0.05 - p * 0.3
    g.scale.setScalar(MathUtils.damp(g.scale.x, 1 + p * 0.18, 4, dt))
  })

  return (
    <group ref={group} rotation={CURL_REST_ROTATION}>
      <mesh geometry={geometry}>
        <meshPhysicalMaterial {...BUTTER_MATERIAL} />
      </mesh>
    </group>
  )
}

/** The travelling pat, big: a rounded slab turned 45° like its small SVG twin,
 *  leaning gently with the cursor. As the hero scrolls away it slumps, drips
 *  faster, then shrinks down toward the golden thread — handing the journey
 *  over to the little traveller below (handoff). Pure function of progress,
 *  so scrolling back up grows it back. With `takeover` (continuous journey)
 *  it shrinks fully to nothing, because the travelling pat has taken its place. */
function Pat({ pointer, progress, onReady, takeover }: Shared & { takeover?: boolean }) {
  const group = useRef<Group>(null)
  const announced = useRef(false)
  const geometry = useMemo(() => createButterPatGeometry(), [])
  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame((state, delta) => {
    const g = group.current
    if (!g) return
    if (!announced.current) {
      announced.current = true
      onReady?.()
    }
    const t = state.clock.elapsedTime
    const dt = Math.min(delta, 0.05)
    const p = progress.current ?? 0
    const px = pointer.current?.x ?? 0
    const py = pointer.current?.y ?? 0
    const sway = Math.sin(t * 0.5) * 0.06
    g.rotation.x = MathUtils.damp(g.rotation.x, -py * 0.16 + p * 0.25, 3.2, dt)
    g.rotation.y = MathUtils.damp(g.rotation.y, Math.PI / 4 + px * 0.28 + sway, 3.2, dt)
    g.rotation.z = MathUtils.damp(g.rotation.z, Math.sin(t * 0.45) * 0.02, 3.2, dt)
    const slump = smooth01(0, 0.55, p)
    const handoff = smooth01(0.55, 0.95, p)
    const grow = 1 + slump * 0.18
    const shrink = 1 - handoff * (takeover ? 1 : 0.85)
    g.scale.set(grow * shrink, (1 - slump * 0.38) * shrink, grow * shrink)
    g.position.y = Math.sin(t * 0.8) * 0.04 - slump * 0.12 - handoff * 0.95
    g.position.x = -handoff * 0.15
  })

  return (
    <group ref={group} rotation={[0, Math.PI / 4, 0]} position={[0, 0.1, 0]}>
      <mesh geometry={geometry}>
        <meshPhysicalMaterial {...BUTTER_MATERIAL} />
      </mesh>
    </group>
  )
}

type Drip = { phase: number; period: number; x: number; z: number; size: number }

const PUDDLE_Y = -1.12
// The pat rests at y=0.1 and is 0.85 tall, turned 45°: melt runs to its lowest
// front corner (the diamond point facing the viewer) and every drop is born there.
const PAT_BOTTOM_Y = 0.1 - 0.85 / 2
const PAT_DRIP_X = -0.24
const PAT_DRIP_Z = 1.05
// Nothing drips at first: scattered droplets converge under the butter and merge
// into the first swelling drop; only then does the drip cycle start.
const DRIP_OPEN_DELAY = 1.4
const CONVERGE_COUNT = 6
// The puddle is formed by the landings themselves: zero size until the first
// drop lands, full size after this many landings (smooth growth in between).
const PUDDLE_FULL_LANDINGS = 6

type Landings = { count: number; at: number }

function makeDrips(count: number, variant: HeroButterVariant): Drip[] {
  return Array.from({ length: count }, (_, i) => {
    const pat = variant === 'pat'
    return {
      phase: i / count,
      // Slower, calmer than v0.2.29: dripping is a subtle detail, not a shower.
      period: 5.2 + (i % 3) * 1.1,
      x: pat ? PAT_DRIP_X + Math.sin(i * 7.3) * 0.04 : Math.sin(i * 12.9898) * 0.3,
      z: pat ? PAT_DRIP_Z + Math.cos(i * 5.1) * 0.04 : Math.cos(i * 78.233) * 0.2,
      size: 0.75 + ((i * 37) % 10) / 22,
    }
  })
}

/** Glossy teardrops under the butter: swell, stretch, detach, fall, splash away.
 *  One clock-driven pass over a fixed pool; landing times feed the puddle pulse. */
function Drips({ progress, lowPower, variant, onLand }: Shared & { variant: HeroButterVariant; onLand: (t: number) => void }) {
  const meshes = useRef<(Mesh | null)[]>([])
  const converge = useRef<(Mesh | null)[]>([])
  const prevCycle = useRef<number[]>([])
  const curlDrips = useMemo(() => makeDrips(lowPower ? 2 : 3, 'curl'), [lowPower])
  const patDrips = useMemo(() => makeDrips(lowPower ? 2 : 3, 'pat'), [lowPower])
  const drips = variant === 'pat' ? patDrips : curlDrips
  const geometry = useMemo(() => new SphereGeometry(0.09, 12, 10), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  const spawn = variant === 'pat' ? { x: PAT_DRIP_X, z: PAT_DRIP_Z } : { x: 0, z: 0 }
  const startY = variant === 'pat' ? PAT_BOTTOM_Y : -0.78

  useFrame((state) => {
    const t = state.clock.elapsedTime
    // Opening: scattered droplets slide together under the butter and merge into the first drop.
    const mergeT = smooth01(0.35, DRIP_OPEN_DELAY, t)
    const appear = smooth01(0, 0.35, t)
    for (let i = 0; i < CONVERGE_COUNT; i++) {
      const mesh = converge.current[i]
      if (!mesh) continue
      if (t >= DRIP_OPEN_DELAY || appear <= 0) {
        mesh.visible = false
        continue
      }
      const a = (i / CONVERGE_COUNT) * Math.PI * 2 + 0.6
      const r = 0.5 + (((i * 53) % 10) / 10) * 0.45
      const sx = spawn.x + Math.cos(a) * r
      const sz = spawn.z + Math.sin(a) * r * 0.6
      const easeIn = mergeT * mergeT
      mesh.visible = true
      mesh.position.set(sx + (spawn.x - sx) * easeIn, startY - 0.04 - easeIn * 0.04, sz + (spawn.z - sz) * easeIn)
      const s = (0.55 + ((i * 29) % 10) / 20) * appear * (1 - mergeT * 0.92)
      mesh.scale.set(Math.max(s, 0.001), Math.max(s * 0.8, 0.001), Math.max(s, 0.001))
    }
    const localT = t - DRIP_OPEN_DELAY
    const p = progress.current ?? 0
    const rate = variant === 'pat' ? 1 + p * 2.2 : 1
    for (let i = 0; i < drips.length; i++) {
      const mesh = meshes.current[i]
      if (!mesh) continue
      if (localT < 0) {
        mesh.visible = false
        continue
      }
      const drip = drips[i]
      const cycle = ((localT * rate) / drip.period + drip.phase) % 1
      if (cycle < 0.55) {
        const g = smooth01(0, 0.55, cycle)
        const s = drip.size * (0.25 + g * 0.75)
        mesh.visible = true
        mesh.position.set(drip.x, startY - g * 0.12, drip.z)
        mesh.scale.set(s, s * (1 + g * 0.9), s)
      } else if (cycle < 0.72) {
        const g = smooth01(0.55, 0.72, cycle)
        mesh.position.set(drip.x, startY - 0.12 - g * 0.22, drip.z)
        mesh.scale.set(drip.size * (1 - g * 0.35), drip.size * (1.9 + g * 1.1), drip.size * (1 - g * 0.35))
      } else if (cycle < 0.94) {
        const g = smooth01(0.72, 0.94, cycle)
        const fallFrom = startY - 0.34
        const fallTo = PUDDLE_Y + 0.06
        mesh.position.set(drip.x, fallFrom - g * g * (fallFrom - fallTo), drip.z)
        const s = drip.size * 0.85
        mesh.scale.set(s, s * 2.3, s)
      } else {
        // Splash: flatten into the puddle and vanish; stamp the landing once, on entry.
        // Each landing counts toward forming the puddle itself.
        const g = smooth01(0.94, 1, cycle)
        if ((prevCycle.current[i] ?? 0) < 0.94) {
          onLand(t)
        }
        mesh.position.set(drip.x, PUDDLE_Y + 0.05, drip.z)
        mesh.scale.set(drip.size * (0.8 + g * 1.6), drip.size * 0.16, drip.size * (0.8 + g * 1.6))
        if (g >= 0.98) mesh.visible = false
      }
      prevCycle.current[i] = cycle
    }
  })

  return (
    <group>
      {Array.from({ length: CONVERGE_COUNT }, (_, i) => (
        <mesh
          key={`c${i}`}
          ref={(m) => {
            converge.current[i] = m
          }}
          geometry={geometry}
          visible={false}
        >
          <meshPhysicalMaterial {...BUTTER_MATERIAL} roughness={0.1} clearcoat={1} clearcoatRoughness={0.12} emissiveIntensity={0.15} />
        </mesh>
      ))}
      {drips.map((drip, i) => (
        <mesh
          key={i}
          ref={(m) => {
            meshes.current[i] = m
          }}
          geometry={geometry}
          visible={false}
        >
          <meshPhysicalMaterial {...BUTTER_MATERIAL} roughness={0.12} clearcoat={0.9} clearcoatRoughness={0.15} emissiveIntensity={0.15} />
        </mesh>
      ))}
    </group>
  )
}

/** The glossy pool the drips land in. It does not exist at first: the landings
 *  themselves form it, growing smoothly from zero to full size over
 *  PUDDLE_FULL_LANDINGS landings, on top of which the scroll growth and the
 *  landing ripple still apply. Always an irregular blob (never a perfect
 *  ellipse), with small scattered satellite drops around it from the second
 *  landing on, pulsing gently with each ripple. */
function Puddle({ progress, variant, landed }: Pick<HeroSceneProps, 'progress'> & { variant: HeroButterVariant; landed: RefObject<Landings> }) {
  const mesh = useRef<Mesh>(null)
  const satellites = useRef<(Mesh | null)[]>([])
  // Irregular blob: the puddle cylinder with its rim radii wobbled by fixed harmonics.
  const geometry = useMemo(() => {
    const g = new CylinderGeometry(1.05, 1.18, 0.07, 48)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const r = Math.hypot(x, z)
      if (r > 0.05) {
        const a = Math.atan2(z, x)
        const f = 1 + 0.13 * Math.sin(3 * a + 1.3) + 0.08 * Math.sin(7 * a + 4.1) + 0.05 * Math.sin(11 * a + 2.0)
        pos.setX(i, x * f)
        pos.setZ(i, z * f)
      }
    }
    g.computeVertexNormals()
    return g
  }, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  const satGeometry = useMemo(() => new SphereGeometry(0.09, 12, 10), [])
  useEffect(() => () => satGeometry.dispose(), [satGeometry])
  const satOffsets = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const a = i * 2.399963 + 0.7
        const rad = 1.3 + (((i * 37) % 10) / 10) * 0.6
        return { x: Math.cos(a) * rad, z: Math.sin(a) * rad * 0.82, size: 0.5 + (((i * 41) % 10) / 10) * 0.7 }
      }),
    [],
  )

  useFrame((state) => {
    const m = mesh.current
    if (!m) return
    const t = state.clock.elapsedTime
    const p = progress.current ?? 0
    const count = landed.current?.count ?? 0
    // Landing growth fraction: 0 at the first frame, 1 once the pool is formed.
    const growth = smooth01(0, PUDDLE_FULL_LANDINGS, count)
    const base = (variant === 'pat' ? 0.55 + p * 0.85 : 0.5 + p * 0.35) * growth
    const age = t - (landed.current?.at ?? -10)
    const ripple = age >= 0 && age < 0.5 ? Math.sin((age / 0.5) * Math.PI) : 0
    const s = base * (1 + ripple * 0.12)
    m.scale.set(s, 1, s * 0.82)
    // Satellites: appear from the 2nd landing on, then breathe with each ripple (never fully gone).
    const satAppear = smooth01(1, 3, count)
    for (let i = 0; i < satOffsets.length; i++) {
      const sat = satellites.current[i]
      if (!sat) continue
      const off = satOffsets[i]
      const breathe = 0.8 + 0.2 * ripple + 0.08 * Math.sin(t * 0.9 + i * 1.7)
      const ss = Math.max(base, 0.001) * off.size * satAppear * breathe
      sat.visible = satAppear > 0.01
      sat.position.set(off.x * (s * 1.28 + 0.04), 0.015, off.z * (s * 1.28 + 0.04))
      sat.scale.set(ss, ss * 0.38, ss)
    }
  })

  return (
    <group position={[0, PUDDLE_Y, 0]}>
      <mesh ref={mesh} geometry={geometry} scale={[0, 1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <meshPhysicalMaterial {...BUTTER_MATERIAL} roughness={0.08} clearcoat={1} clearcoatRoughness={0.1} emissiveIntensity={0.12} />
      </mesh>
      {satOffsets.map((off, i) => (
        <mesh
          key={i}
          ref={(m) => {
            satellites.current[i] = m
          }}
          geometry={satGeometry}
          visible={false}
        >
          <meshPhysicalMaterial {...BUTTER_MATERIAL} roughness={0.08} clearcoat={1} clearcoatRoughness={0.1} emissiveIntensity={0.12} />
        </mesh>
      ))}
    </group>
  )
}

export default function ButterHeroScene({ pointer, progress, active, lowPower, variant = 'curl', takeover, puddleShow, accentFrom, accentTo, onReady }: HeroSceneProps) {
  // Landing ledger (drip → puddle growth + pulse), owned here so Drips never writes a prop.
  const landed = useRef<Landings>({ count: 0, at: -10 })
  const shared = { pointer, progress, lowPower, onReady }
  return (
    <Canvas
      dpr={lowPower ? [1, 1.3] : [1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ fov: 30, position: [0, 0, 6.4], near: 0.1, far: 40 }}
      frameloop={active ? 'always' : 'never'}
      style={{ pointerEvents: 'none' }}
      aria-hidden
    >
      <StudioLights accentFrom={accentFrom} accentTo={accentTo} />
      {variant === 'pat' ? <Pat {...shared} takeover={takeover} /> : <Curl {...shared} />}
      <Drips {...shared} variant={variant} onLand={(t) => { landed.current.count += 1; landed.current.at = t }} />
      {puddleShow ? <Puddle progress={progress} variant={variant} landed={landed} /> : null}
      {lowPower ? null : <Sparkles count={34} scale={[6.5, 4.2, 3]} size={2.2} speed={0.2} opacity={0.5} color="#ffe6a8" noise={0.6} />}
    </Canvas>
  )
}
