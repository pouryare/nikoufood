'use client'

import { Sparkles } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { MathUtils, SphereGeometry, type Group, type Mesh } from 'three'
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
      // The first real frame is on screen: the still image underneath can fade away.
      announced.current = true
      onReady?.()
    }
    const t = state.clock.elapsedTime
    const dt = Math.min(delta, 0.05)
    const p = progress.current ?? 0
    const px = pointer.current?.x ?? 0
    const py = pointer.current?.y ?? 0
    // Lean toward the cursor, breathe a little, and roll away as the page scrolls on.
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
 *  so scrolling back up grows it back. */
function Pat({ pointer, progress, onReady }: Shared) {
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
    // Yaw base π/4 (the diamond pose), gentle lean, slow sway.
    const sway = Math.sin(t * 0.5) * 0.06
    g.rotation.x = MathUtils.damp(g.rotation.x, -py * 0.16 + p * 0.25, 3.2, dt)
    g.rotation.y = MathUtils.damp(g.rotation.y, Math.PI / 4 + px * 0.28 + sway, 3.2, dt)
    g.rotation.z = MathUtils.damp(g.rotation.z, Math.sin(t * 0.45) * 0.02, 3.2, dt)
    // Slump on scroll, then shrink-dip away (handoff).
    const slump = smooth01(0, 0.55, p)
    const handoff = smooth01(0.55, 0.95, p)
    const grow = 1 + slump * 0.18
    const shrink = 1 - handoff * 0.85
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
// The pat's underside and footprint (it rests at y=0.1, is 0.85 tall, and turns 45°):
// drips are born on its bottom face, inside the diamond, and land in the puddle below it.
const PAT_BOTTOM_Y = 0.1 - 0.85 / 2
const PAT_FOOTPRINT_R = 1.7

function makeDrips(count: number, variant: HeroButterVariant): Drip[] {
  return Array.from({ length: count }, (_, i) => {
    // Deterministic pseudo-random spread (no per-frame allocation, stable across renders).
    // Pat drips stay inside the rotated footprint (|x|+|z| ≤ R keeps them under the slab).
    const x = Math.sin(i * 12.9898) * 0.62
    const z = Math.cos(i * 78.233) * 0.4
    const patX = x * 0.55
    const patZ = (i % 2 === 0 ? 1 : -1) * (PAT_FOOTPRINT_R - Math.abs(patX)) * 0.55
    return {
      phase: i / count,
      period: 3.4 + (i % 3) * 0.7,
      x: variant === 'pat' ? patX : x,
      z: variant === 'pat' ? patZ : z,
      size: 0.75 + ((i * 37) % 10) / 22,
    }
  })
}

/** Glossy teardrops under the butter: swell, stretch, detach, fall, splash away.
 *  One clock-driven pass over a fixed pool; landing times feed the puddle pulse. */
function Drips({ progress, lowPower, variant, onLand }: Shared & { variant: HeroButterVariant; onLand: (t: number) => void }) {
  const meshes = useRef<(Mesh | null)[]>([])
  const prevCycle = useRef<number[]>([])
  const curlDrips = useMemo(() => makeDrips(lowPower ? 2 : 5, 'curl'), [lowPower])
  const patDrips = useMemo(() => makeDrips(lowPower ? 2 : 5, 'pat'), [lowPower])
  const drips = variant === 'pat' ? patDrips : curlDrips
  const geometry = useMemo(() => new SphereGeometry(0.09, 12, 10), [])
  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const p = progress.current ?? 0
    const rate = variant === 'pat' ? 1 + p * 2.2 : 1
    for (let i = 0; i < drips.length; i++) {
      const mesh = meshes.current[i]
      if (!mesh) continue
      const drip = drips[i]
      const cycle = ((t * rate) / drip.period + drip.phase) % 1
      const startY = variant === 'pat' ? PAT_BOTTOM_Y : -0.78
      if (cycle < 0.55) {
        // Swelling at the underside.
        const g = smooth01(0, 0.55, cycle)
        const s = drip.size * (0.25 + g * 0.75)
        mesh.visible = true
        mesh.position.set(drip.x, startY - g * 0.12, drip.z)
        mesh.scale.set(s, s * (1 + g * 0.9), s)
      } else if (cycle < 0.72) {
        // Stretching just before it lets go.
        const g = smooth01(0.55, 0.72, cycle)
        mesh.position.set(drip.x, startY - 0.12 - g * 0.22, drip.z)
        mesh.scale.set(drip.size * (1 - g * 0.35), drip.size * (1.9 + g * 1.1), drip.size * (1 - g * 0.35))
      } else if (cycle < 0.94) {
        // Falling to the puddle (accelerating ease-in).
        const g = smooth01(0.72, 0.94, cycle)
        const fallFrom = startY - 0.34
        const fallTo = PUDDLE_Y + 0.06
        mesh.position.set(drip.x, fallFrom - g * g * (fallFrom - fallTo), drip.z)
        const s = drip.size * 0.85
        mesh.scale.set(s, s * 2.3, s)
      } else {
        // Splash: flatten into the puddle and vanish; stamp the landing once, on entry.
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
      {drips.map((drip, i) => (
        <mesh
          key={i}
          ref={(m) => {
            meshes.current[i] = m
          }}
          geometry={geometry}
        >
          <meshPhysicalMaterial {...BUTTER_MATERIAL} roughness={0.12} clearcoat={0.9} clearcoatRoughness={0.15} emissiveIntensity={0.15} />
        </mesh>
      ))}
    </group>
  )
}

/** The glossy pool the drips land in: grows with scroll, ripples on each landing. */
function Puddle({ progress, variant, landedAt }: Pick<HeroSceneProps, 'progress'> & { variant: HeroButterVariant; landedAt: RefObject<number> }) {
  const mesh = useRef<Mesh>(null)

  useFrame((state) => {
    const m = mesh.current
    if (!m) return
    const p = progress.current ?? 0
    const base = variant === 'pat' ? 0.55 + p * 0.85 : 0.5 + p * 0.35
    // landedAt is the clock time of the last drip landing; ripple for half a second after.
    const age = state.clock.elapsedTime - (landedAt.current ?? -10)
    const pulse = age >= 0 && age < 0.5 ? Math.sin((age / 0.5) * Math.PI) * 0.12 : 0
    const s = base * (1 + pulse)
    m.scale.set(s, 1, s * 0.82)
  })

  return (
    <mesh ref={mesh} position={[0, PUDDLE_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[1.05, 1.18, 0.07, 40]} />
      <meshPhysicalMaterial {...BUTTER_MATERIAL} roughness={0.08} clearcoat={1} clearcoatRoughness={0.1} emissiveIntensity={0.12} />
    </mesh>
  )
}

export default function ButterHeroScene({ pointer, progress, active, lowPower, variant = 'curl', accentFrom, accentTo, onReady }: HeroSceneProps) {
  // Local landing stamp (drip → puddle pulse). Owned here so Drips never writes a prop.
  const landedAt = useRef(-10)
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
      {variant === 'pat' ? <Pat {...shared} /> : <Curl {...shared} />}
      <Drips {...shared} variant={variant} onLand={(t) => { landedAt.current = t }} />
      <Puddle progress={progress} variant={variant} landedAt={landedAt} />
      {lowPower ? null : <Sparkles count={34} scale={[6.5, 4.2, 3]} size={2.2} speed={0.2} opacity={0.5} color="#ffe6a8" noise={0.6} />}
    </Canvas>
  )
}
