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

/**
 * A single client boundary that pulls in the decorative/behavioural effects only after
 * the first paint (and after the browser is idle), so they never block the LCP element
 * or the initial hydration. Each child is still gated by its own CMS switch.
 */
export function DeferredEffects(props: Props) {
  // Nothing renders on the server or the first client render; the effects mount one tick later.
  const [ready, setReady] = useState(false)
  useEffect(() => {
    setReady(true)
  }, [])
  if (!ready) return null

  const { fx } = props
  return (
    <>
      <Ambience lamp={fx.lamp} pattern={fx.pattern} grain={fx.grain} />
      {fx.smoothScroll ? <SmoothScroll /> : null}
      {fx.magneticButtons ? <Magnetic /> : null}
      {fx.moltenButtons ? <MoltenButtons /> : null}
      {fx.goldCursor ? <GoldCursor labels={props.cursorLabels} /> : null}
      {fx.stretchyTitles ? <StretchTitles /> : null}
      <HolidayGate holidays={props.holidays} enabled={props.holidaysEnabled} closeLabel={props.holidayCloseLabel} />
      {fx.sound ? (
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
    </>
  )
}