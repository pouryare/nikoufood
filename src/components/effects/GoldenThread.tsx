'use client'

import { useEffect, useId, useRef, type ReactNode } from 'react'
import { prefersReducedMotion } from '@/lib/webgl'

/** Viewport height at which the thread reaches a section label. */
const TIP = 0.64

export function GoldenThread({ children }: { children: ReactNode }) {
  const zoneRef = useRef<HTMLDivElement>(null)
  const railRef = useRef<SVGGElement>(null)
  const baseRef = useRef<SVGLineElement>(null)
  const glowRef = useRef<SVGLineElement>(null)
  const lineRef = useRef<SVGLineElement>(null)
  const headRef = useRef<SVGGElement>(null)
  const ticksRef = useRef<SVGPathElement>(null)
  const glowId = useId()

  useEffect(() => {
    const zone = zoneRef.current
    const rail = railRef.current
    const base = baseRef.current
    const glow = glowRef.current
    const line = lineRef.current
    const head = headRef.current
    const ticks = ticksRef.current
    if (!zone || !rail || !base || !glow || !line || !head || !ticks) return
    const still = prefersReducedMotion()
    let anchors: { el: HTMLElement; y: number }[] = []
    let end = 0
    let frame = 0
    let layoutDirty = true
    let active = true

    const measure = () => {
      const bounds = zone.getBoundingClientRect()
      const labels = Array.from(zone.querySelectorAll<HTMLElement>('[data-thread]'))
        .filter((el) => el.offsetParent !== null)
        .map((el) => {
          const rect = el.getBoundingClientRect()
          // Reveal animations translate headings vertically. Remove that offset from the measured position.
          const translateY = new DOMMatrixReadOnly(getComputedStyle(el).transform).m42
          const finish = el.dataset.thread === 'end'
          return {
            el, finish,
            x: rect.right - bounds.left,
            y: (finish ? rect.bottom : rect.top + rect.height / 2) - bounds.top - translateY,
          }
        })
      const width = zone.clientWidth
      const right = Math.max(width * 0.8, ...labels.filter(({ finish }) => !finish).map(({ x }) => x))
      const gutter = Math.min(width - 10, right + Math.min(38, (width - right) / 2))
      const finish = labels.find((label) => label.finish)
      end = Math.max(0, Math.min(zone.clientHeight - 12, finish ? finish.y + 20 : zone.clientHeight - 20))
      for (const { el } of anchors) el.removeAttribute('data-thread-on')
      anchors = labels.filter(({ y }) => y >= 0 && y <= end)
      rail.setAttribute('transform', `translate(${gutter} 0)`)
      base.setAttribute('y2', String(end))
      ticks.setAttribute('d', labels.filter(({ x, y, finish }) => !finish && x >= right - 40 && y >= 0 && y <= end)
        .map(({ y }) => `M-8 ${y}H0`).join(' '))
    }

    const update = () => {
      frame = 0
      if (layoutDirty) {
        layoutDirty = false
        measure()
      }
      const depth = still ? end : Math.max(0, Math.min(end, window.innerHeight * TIP - zone.getBoundingClientRect().top))
      const position = depth.toFixed(2)
      // The fill and marker share the same SVG and endpoint, including during native scroll.
      glow.setAttribute('y2', position)
      line.setAttribute('y2', position)
      head.setAttribute('transform', `translate(0 ${position})`)
      head.style.visibility = depth > 0 && !still ? 'visible' : 'hidden'
      for (const { el, y } of anchors) el.toggleAttribute('data-thread-on', depth >= y)
    }
    const schedule = () => {
      if (active && !frame) frame = requestAnimationFrame(update)
    }
    const rebuild = () => {
      layoutDirty = true
      schedule()
    }
    update()
    const observer = new ResizeObserver(rebuild)
    observer.observe(zone)
    void document.fonts?.ready.then(rebuild)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', rebuild)
    return () => {
      active = false
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', rebuild)
      if (frame) cancelAnimationFrame(frame)
      for (const { el } of anchors) el.removeAttribute('data-thread-on')
    }
  }, [])

  return (
    <div ref={zoneRef} className="thread-zone">
      <svg aria-hidden className="thread-svg">
        <defs>
          <radialGradient id={glowId}>
            <stop offset="0" stopColor="var(--nk-cream)" stopOpacity="0.8" />
            <stop offset="0.35" stopColor="var(--nk-gold)" stopOpacity="0.38" />
            <stop offset="1" stopColor="var(--nk-gold)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g ref={railRef}>
          <line ref={baseRef} className="thread-base" />
          <path ref={ticksRef} className="thread-base thread-ticks" />
          <line ref={glowRef} className="thread-glow" />
          <line ref={lineRef} className="thread-line" />
          <g ref={headRef} className="thread-head" style={{ visibility: 'hidden' }}>
            <circle r="12" fill={`url(#${glowId})`} />
            <circle r="2.5" className="thread-head-core" />
          </g>
        </g>
      </svg>
      {children}
    </div>
  )
}
