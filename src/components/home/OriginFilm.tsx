'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Image from 'next/image'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { cn } from '@/lib/cn'
import type { SoundName } from '@/lib/effects'
import { toFa } from '@/lib/format'
import { emitSound } from '@/lib/sound'
import { prefersReducedMotion, wantsLessData } from '@/lib/webgl'
import { FilmArt, type FilmArtName } from './FilmArt'

type Picture = { url: string; alt: string; focal?: string }

/** One picture area: a whole scene, or one half of a split scene. */
export type FilmSide = {
  title?: string | null
  text?: string | null
  image?: Picture | null
  imageMobile?: Picture | null
  video?: { url: string } | null
  /** An upright clip for phones; without it, phones show the middle of the wide clip. */
  videoMobile?: { url: string } | null
  art?: FilmArtName | null
}

type SceneSound = { sound?: SoundName | null }
export type FilmScene =
  | ({ layout: 'single'; kicker: string; side: FilmSide } & SceneSound)
  | ({ layout: 'split'; kicker: string; plant: FilmSide; animal: FilmSide } & SceneSound)

type Props = {
  eyebrow?: string | null
  intro?: string | null
  /** Sentence shown over the top of the movie; empty hides it. */
  caption?: string | null
  captionEnabled?: boolean | null
  captionAlign?: 'center' | 'start' | 'end' | null
  captionSize?: 'small' | 'medium' | 'large' | null
  /** Dark edge fade on all four sides, as percent of each edge (0 = off, max 30). */
  vignette?: number | null
  plantLabel?: string | null
  animalLabel?: string | null
  /** One finished film (optional): replaces the per-scene pictures. */
  film?: { url: string; filesize?: number } | null
  filmMobile?: { url: string; filesize?: number } | null
  chapterStarts?: number[]
  directScroll?: boolean
  containFilm?: boolean
  scenes: FilmScene[]
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (v: number) => {
  const t = clamp(v)
  return t * t * (3 - 2 * t)
}
/** How much scrolling each scene gets, in screen heights. */
const SCENE_SCROLL = 0.85
const MAX_BUFFERED_FILM_BYTES = 16 * 1024 * 1024
/** The share of a scene's scroll spent changing over to the next one. */
const CHANGE = 0.26

type Enter = 'none' | 'fade' | 'open' | 'close' | 'slide'
/** How a scene arrives depends on what came before: a split "opens" from the middle, a whole view "closes" over a split. */
function enterOf(scenes: FilmScene[], i: number): Enter {
  if (i === 0) return 'none'
  const prev = scenes[i - 1].layout
  const cur = scenes[i].layout
  if (prev === 'single') return cur === 'single' ? 'fade' : 'open'
  return cur === 'single' ? 'close' : 'slide'
}

const hasPhoto = (side: FilmSide) => Boolean(side.video || side.videoMobile || side.image)
/** Sounds that keep playing while their scene is on screen; the others play once. */
const LOOPING: SoundName[] = ['farm', 'milk']

function SideMedia({ side, baked }: { side: FilmSide; baked: boolean }) {
  if (baked) return null
  return (
    <div className="film-media" data-media={hasPhoto(side) ? 'photo' : 'art'}>
      {side.video || side.videoMobile ? (
        // The browser picks the upright clip on phones and the wide one elsewhere.
        <video muted playsInline preload="metadata" poster={side.image?.url ?? side.imageMobile?.url} aria-hidden tabIndex={-1}>
          {side.video ? <source src={side.video.url} media={side.videoMobile ? '(min-width: 768px)' : undefined} /> : null}
          {side.videoMobile ? <source src={side.videoMobile.url} /> : null}
        </video>
      ) : side.image ? (
        <>
          <Image
            src={side.image.url}
            alt={side.image.alt}
            fill
            sizes="(min-width: 768px) 75vw, 100vw"
            style={{ objectPosition: side.image.focal }}
            className={cn('object-cover', side.imageMobile && 'max-md:hidden')}
          />
          {side.imageMobile ? (
            <Image src={side.imageMobile.url} alt={side.imageMobile.alt} fill sizes="100vw" style={{ objectPosition: side.imageMobile.focal }} className="object-cover md:hidden" />
          ) : null}
        </>
      ) : side.art ? (
        <FilmArt name={side.art} className="film-art" />
      ) : null}
    </div>
  )
}

/** The progress line: one strand for shared scenes, two strands (plant above, animal below) for split ones. */
function FilmPath({ scenes, current }: { scenes: FilmScene[]; current: number }) {
  const n = scenes.length
  const w = n * 100
  const x = (i: number) => w - 50 - i * 100 // right to left, like the page
  const y = (scene: FilmScene) => (scene.layout === 'split' ? [11, 29] : [20])
  const d: string[] = [`M${w} 20H${x(0)}`, `M${x(n - 1)} 20H0`]
  // first and last strands only make sense for whole scenes; split ends get short stubs to each strand
  if (scenes[0].layout === 'split') d[0] = `M${w} 20C${w - 25} 20 ${w - 25} 11 ${x(0)} 11M${w} 20C${w - 25} 20 ${w - 25} 29 ${x(0)} 29`
  if (scenes[n - 1].layout === 'split') d[1] = `M${x(n - 1)} 11C25 11 25 20 0 20M${x(n - 1)} 29C25 29 25 20 0 20`
  for (let i = 0; i < n - 1; i++) {
    const from = y(scenes[i])
    const to = y(scenes[i + 1])
    const a = x(i)
    const b = x(i + 1)
    const m = (a + b) / 2
    const pairs = from.length === to.length ? from.map((v, k) => [v, to[k]]) : from.length === 1 ? to.map((v) => [from[0], v]) : from.map((v) => [v, to[0]])
    for (const [y1, y2] of pairs) d.push(y1 === y2 ? `M${a} ${y1}H${b}` : `M${a} ${y1}C${m} ${y1} ${m} ${y2} ${b} ${y2}`)
  }
  const lines = (className: string) => (
    <svg viewBox={`0 0 ${w} 40`} preserveAspectRatio="none" className={className}>
      <path d={d.join('')} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
    </svg>
  )
  return (
    <div className="film-path" aria-hidden>
      {lines('film-path-base')}
      {lines('film-path-fill')}
      {scenes.map((scene, i) => {
        const state = cn(i === current && 'is-current', i < current && 'is-done')
        const right = `${((i + 0.5) / n) * 100}%`
        const [first, second] = scene.kicker.split('|').map((s) => s.trim())
        return scene.layout === 'split' ? (
          <span key={i} className={cn('film-path-stop', state)} style={{ right }}>
            <i className="film-path-dot" style={{ top: '27.5%' }} />
            <i className="film-path-dot film-path-dot-b" style={{ top: '72.5%' }} />
            <span className="film-path-label film-path-label-top">{first}</span>
            <span className="film-path-label">{second ?? ''}</span>
          </span>
        ) : (
          <span key={i} className={cn('film-path-stop', state)} style={{ right }}>
            <i className="film-path-dot" style={{ top: '50%' }} />
            <span className="film-path-label">{scene.kicker}</span>
          </span>
        )
      })}
    </div>
  )
}

const subscribeMotion = (notify: () => void) => {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)')
  query.addEventListener('change', notify)
  return () => query.removeEventListener('change', notify)
}

/** False on the server and during hydration (so the page starts as a plain list), then true wherever motion is welcome. */
const useMotionAllowed = () =>
  useSyncExternalStore(
    subscribeMotion,
    () => !prefersReducedMotion(),
    () => false,
  )

/**
 * «از مزرعه تا سفره»: one pinned stage; scrolling moves through the scenes.
 * A scene is a whole view (a step both butters share) or split in two (plant | animal).
 * Without JavaScript, or when the visitor asks for less motion, the same content is a plain list.
 */
export function OriginFilm({ eyebrow, intro, caption, captionEnabled = true, captionAlign, captionSize, vignette, plantLabel, animalLabel, film, filmMobile, scenes, chapterStarts, containFilm, directScroll = false }: Props) {
  const rootRef = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const bakedRef = useRef<HTMLVideoElement>(null)
  const bakedProgress = useRef(0)
  const sceneRefs = useRef<(HTMLLIElement | null)[]>([])
  const pinned = useMotionAllowed()
  const [current, setCurrent] = useState(0)
  const [inside, setInside] = useState(false)
  const count = scenes.length
  const baked = Boolean(film || filmMobile)

  const seekBaked = useCallback(() => {
    const video = bakedRef.current
    if (!video || video.seeking || video.readyState < 1 || !Number.isFinite(video.duration)) return
    // Keep only the latest scroll position while the decoder finishes its current frame.
    const target = bakedProgress.current * Math.max(0, video.duration - 0.015)
    if (Math.abs(video.currentTime - target) > 0.02) video.currentTime = target
  }, [])

  useEffect(() => {
    const video = bakedRef.current
    if (!video || !pinned) return
    const phone = window.matchMedia('(max-width: 767px)').matches
    const source = (phone ? filmMobile : film) ?? film ?? filmMobile
    if (!source) return
    const url = new URL(source.url, window.location.href)
    const controller = new AbortController()
    let objectUrl: string | undefined

    // Buffer short same-origin films so scroll seeking can read any byte even if the CDN ignores Range.
    if (source.filesize && source.filesize <= MAX_BUFFERED_FILM_BYTES && url.origin === window.location.origin && !wantsLessData()) {
      fetch(url, { signal: controller.signal })
        .then(async (response) => {
          if (!response.ok || response.status !== 200) throw new Error('Could not buffer the full film')
          const blob = await response.blob()
          if (blob.size !== source.filesize) throw new Error('Incomplete film')
          if (controller.signal.aborted) return
          objectUrl = URL.createObjectURL(blob)
          video.src = objectUrl
        })
        .catch(() => {
          if (!controller.signal.aborted) video.src = source.url
        })
    } else {
      video.src = source.url
    }

    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [pinned, film, filmMobile])

  const render = useCallback(
    (p: number) => {
      let x = p * count
      if (chapterStarts) {
        const next = chapterStarts.findIndex((start) => start > p)
        const index = next === -1 ? count - 1 : next - 1
        const start = chapterStarts[index]
        const end = chapterStarts[index + 1] ?? 1
        x = index + clamp((p - start) / (end - start))
      }
      const scrub = (video: HTMLVideoElement, k: number) => {
        if (video.preload !== 'auto') video.preload = 'auto'
        if (video.seeking || video.readyState < 1 || !Number.isFinite(video.duration)) return
        const target = k * Math.max(0, video.duration - 0.05)
        if (Math.abs(video.currentTime - target) > 0.03) video.currentTime = target
      }
      for (let i = 0; i < count; i++) {
        const el = sceneRefs.current[i]
        if (!el) continue
        const enter = i === 0 ? 1 : smooth((x - (i - CHANGE)) / CHANGE)
        const exit = i === count - 1 ? 0 : smooth((x - (i + 1 - CHANGE)) / CHANGE)
        const k = clamp(x - i)
        el.style.setProperty('--in', enter.toFixed(4))
        el.style.setProperty('--out', exit.toFixed(4))
        el.style.setProperty('--k', k.toFixed(3))
        el.toggleAttribute('data-covered', exit > 0.999)
        if (Math.abs(x - i - 0.5) < 1.5) el.querySelectorAll('video').forEach((video) => scrub(video, k))
      }
      bakedProgress.current = p
      seekBaked()
      rootRef.current?.style.setProperty('--path', (directScroll ? p : Math.min(1, (x + 0.5) / count)).toFixed(4))
      setCurrent((prev) => {
        const next = Math.min(count - 1, Math.max(0, Math.floor(x + (chapterStarts ? 0 : CHANGE / 2))))
        return next === prev ? prev : next
      })
    },
    [count, chapterStarts, directScroll, seekBaked],
  )

  useGSAP(
    () => {
      if (!pinned || !trackRef.current || count === 0) return
      gsap.registerPlugin(ScrollTrigger)
      const proxy = { p: 0 }
      const tween = gsap.to(proxy, {
        p: 1,
        ease: 'none',
        scrollTrigger: { trigger: trackRef.current, start: 'top top', end: 'bottom bottom', scrub: directScroll ? true : 0.45, onToggle: (self) => setInside(self.isActive) },
        onUpdate: () => render(proxy.p),
      })
      render(tween.scrollTrigger?.progress ?? 0)
      return () => {
        tween.scrollTrigger?.kill()
        tween.kill()
      }
    },
    { dependencies: [pinned, count, directScroll, render], scope: rootRef },
  )

  // Each scene can have its own sound (only heard while sound is on).
  const sceneSound = scenes[current]?.sound
  useEffect(() => {
    if (!inside || !sceneSound) return
    if (!LOOPING.includes(sceneSound)) {
      emitSound(sceneSound)
      return
    }
    emitSound(sceneSound, 'start')
    return () => emitSound(sceneSound, 'stop')
  }, [inside, sceneSound])

  if (count === 0) return null

  const copy = (side: FilmSide, tag?: string | null) => (
    <>
      {tag ? <span className="film-tag">{tag}</span> : null}
      {side.title ? <h3 className="film-title">{side.title}</h3> : null}
      {side.text ? <p className="film-text">{side.text}</p> : null}
    </>
  )

  const vignettePct = Math.min(30, Math.max(0, vignette ?? 16))
  const showCaption = captionEnabled !== false && Boolean(caption?.trim())
  const stageStyle = {
    '--scenes': count,
    ...(vignettePct > 0 ? { '--film-vignette': `${vignettePct}%` } : {}),
  } as CSSProperties

  return (
    <section
      ref={rootRef}
      className="film"
      data-mood="film"
      data-mode={pinned ? 'pinned' : 'list'}
      data-baked={baked ? '' : undefined}
      data-contain-film={containFilm ? '' : undefined}
      data-vignette={vignettePct > 0 ? '' : undefined}
      aria-labelledby={showCaption ? 'film-caption' : undefined}
      style={stageStyle}
    >
      {eyebrow || intro ? (
        <div className="wrap pt-[clamp(4.5rem,10vw,9rem)] pb-[clamp(2.5rem,5vw,4rem)]">
          <div className="max-w-3xl">
            {eyebrow ? (
              <p data-reveal className="eyebrow">
                {eyebrow}
              </p>
            ) : null}
            {intro ? (
              <p data-reveal style={{ '--i': 1 } as CSSProperties} className={eyebrow ? 'mt-6 text-lead text-muted' : 'text-lead text-muted'}>
                {intro}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      <div ref={trackRef} className="film-track" style={pinned ? { height: `calc(${count * SCENE_SCROLL} * 100svh * var(--run, 1) + 100svh)` } : undefined}>
        <div className="film-stage">
          {baked ? <video ref={bakedRef} className="film-baked" muted playsInline preload={pinned ? "auto" : "metadata"} onLoadedData={pinned ? seekBaked : undefined} onSeeked={pinned ? seekBaked : undefined} controls={!pinned} src={pinned ? undefined : (film?.url ?? filmMobile?.url)} aria-hidden={pinned} tabIndex={pinned ? -1 : undefined} /> : null}
          {vignettePct > 0 ? <div className="film-vignette" aria-hidden /> : null}
          {showCaption ? (
            <p id="film-caption" className="film-caption" data-align={captionAlign ?? 'center'} data-size={captionSize ?? 'medium'}>
              {caption}
            </p>
          ) : null}
          <ol className="film-scenes">
            {scenes.map((scene, i) => {
              const enter = baked ? (i === 0 ? 'none' : 'fade') : enterOf(scenes, i)
              const exit = !baked && i < count - 1 && enterOf(scenes, i + 1) === 'slide' ? 'slide' : 'cover'
              return (
                <li
                  key={i}
                  ref={(el) => {
                    sceneRefs.current[i] = el
                  }}
                  className="film-scene"
                  data-layout={scene.layout}
                  data-photo={scene.layout === 'single' && !baked && hasPhoto(scene.side) ? '' : undefined}
                  data-enter={enter}
                  data-exit={exit}
                >
                  {scene.layout === 'single' ? (
                    <>
                      <SideMedia side={scene.side} baked={baked} />
                      <div className="film-copy wrap">
                        <div className="film-copy-in">
                          <p className="film-number" aria-hidden>
                            {toFa(String(i + 1).padStart(2, '0'))}
                          </p>
                          <p className="eyebrow">{scene.kicker}</p>
                          {copy(scene.side)}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      {(['plant', 'animal'] as const).map((key) => (
                        <div key={key} className={`film-half film-half-${key}`}>
                          <div className="film-half-in">
                            <SideMedia side={scene[key]} baked={baked} />
                            <div className="film-half-copy">{copy(scene[key], key === 'plant' ? plantLabel : animalLabel)}</div>
                          </div>
                        </div>
                      ))}
                      <span className="film-divider" aria-hidden />
                    </>
                  )}
                </li>
              )
            })}
          </ol>
          {pinned ? <FilmPath scenes={scenes} current={current} /> : null}
        </div>
      </div>
    </section>
  )
}
