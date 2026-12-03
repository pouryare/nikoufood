'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import type { MusicFiles, SoundFiles } from '@/lib/effects'
import type { SiteSetting } from '@/payload-types'

// The heavy, purely-behavioural effects are loaded lazily, after the page is already
// interactive. They add no above-the-fold content, so deferring them keeps the main
// thread free for the first paint and the LCP element instead of competing with it.
const Ambience = dynamic(() => import('@/components/effects/Ambience').then((m) => m.Ambience), { ssr: false })
const SoundToggle = dynamic(() => import('@/components/effects/Sound').then((m) => m.SoundToggle), { ssr: false })
const HolidayGate = dynamic(() => import('@/components/effects/HolidayGate').then((m) => m.HolidayGate), { ssr: false })
const Magnetic = dynamic(() => import('@/components/effects/Magnetic').then((m) => m.Magnetic), { ssr: false })
const MoltenButtons = dynamic(() => import('@/components/effects/MoltenButtons').then((m) => m.MoltenButtons), { ssr: false })
const GoldCursor = dynamic(() => import('@/components/effects/GoldCursor').then((m) => m.GoldCursor), { ssr: false })
const StretchTitles = dynamic(() => import('@/components/effects/StretchTitles').then((m) => m.StretchTitles), { ssr: false })
const SmoothScroll = dynamic(() => import('@/components/effects/SmoothScroll').then((m) => m.SmoothScroll), { ssr: false })

type Props = {
  fx: {
    lamp: boolean
    pattern: boolean
    grain: boolean
    sound: boolean
    soundOnAtStart: boolean
    music: boolean
    microSounds: boolean
    musicVolume: number
    sfxVolume: number
    magneticButtons: boolean
    moltenButtons: boolean
    goldCursor: boolean
    stretchyTitles: boolean
    smoothScroll: boolean
  }
  soundFiles: SoundFiles
  musicFiles: MusicFiles
  soundLabels: { on: string; off: string }
  cursorLabels: { view: string; drag: string }
  holidays: SiteSetting['holidays']
  holidaysEnabled: boolean
  holidayCloseLabel: string
}

// Mounting order. The cheap, user-facing controls come first so the sound button and the
// cursor never feel late; the expensive canvas/observer work comes last.
const ORDER = ['sound', 'holiday', 'goldCursor', 'magnetic', 'moltenButtons', 'stretchTitles', 'smoothScroll', 'ambience'] as const
type Key = (typeof ORDER)[number]

/** Which effects this page actually asked for. */
function enabledKeys(fx: Props['fx']): Key[] {
  const on: Record<Key, boolean> = {
    sound: fx.sound,
    holiday: true, // HolidayGate decides on its own whether a holiday is active.
    goldCursor: fx.goldCursor,
    magnetic: fx.magneticButtons,
    moltenButtons: fx.moltenButtons,
    stretchTitles: fx.stretchyTitles,
    smoothScroll: fx.smoothScroll,
    ambience: true, // Ambience renders nothing when lamp/pattern/grain are all off.
  }
  return ORDER.filter((key) => on[key])
}

/** One idle slice per effect, so the browser stays responsive between mounts. */
function idle(run: () => void): () => void {
  const host = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void }
  if (typeof host.requestIdleCallback === 'function') {
    const id = host.requestIdleCallback(run, { timeout: 1500 })
    return () => host.cancelIdleCallback?.(id)
  }
  const id = window.setTimeout(run, 90)
  return () => window.clearTimeout(id)
}

/**
 * A single client boundary that pulls in the decorative/behavioural effects only after
 * the first paint, and mounts them ONE PER IDLE SLICE.
 *
 * Mounting them all in a single pass (the obvious approach) puts every dynamic import,
 * AudioContext, canvas and IntersectionObserver into one multi-hundred-millisecond task,
 * which is exactly what tanks TBT. Spreading them out keeps each task small.
 */
export function DeferredEffects(props: Props) {
  const [mounted, setMounted] = useState<Key[]>([])

  useEffect(() => {
    const queue = enabledKeys(props.fx)
    let cancelled = false
    let cancelSlice: (() => void) | null = null

    const step = () => {
      if (cancelled) return
      const next = queue.shift()
      if (!next) return
      setMounted((prev) => (prev.includes(next) ? prev : [...prev, next]))
      cancelSlice = idle(step)
    }

    cancelSlice = idle(step)
    return () => {
      cancelled = true
      if (cancelSlice) cancelSlice()
    }
    // The switches are read once, on mount; changing them later is not a supported flow.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const { fx } = props
  return (
    <>
      {mounted.includes('sound') ? (
        <SoundToggle
          files={props.soundFiles}
          musicFiles={props.musicFiles}
          labels={props.soundLabels}
          startOn={fx.soundOnAtStart}
          music={fx.music}
          micro={fx.microSounds}
          musicVolume={fx.musicVolume}
          sfxVolume={fx.sfxVolume}
        />
      ) : null}
      {mounted.includes('holiday') ? (
        <HolidayGate holidays={props.holidays} enabled={props.holidaysEnabled} closeLabel={props.holidayCloseLabel} />
      ) : null}
      {mounted.includes('goldCursor') ? <GoldCursor labels={props.cursorLabels} /> : null}
      {mounted.includes('magnetic') ? <Magnetic /> : null}
      {mounted.includes('moltenButtons') ? <MoltenButtons /> : null}
      {mounted.includes('stretchTitles') ? <StretchTitles /> : null}
      {mounted.includes('smoothScroll') ? <SmoothScroll /> : null}
      {mounted.includes('ambience') ? <Ambience lamp={fx.lamp} pattern={fx.pattern} grain={fx.grain} /> : null}
    </>
  )
}