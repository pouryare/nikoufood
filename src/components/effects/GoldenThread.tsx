'use client'

import { useEffect, useId, useRef, type ReactNode } from 'react'

const TIP = 0.64
const MAX_CURVE_WIDTH = 24
const MIN_CURVE_WIDTH = 12
const EDGE_CLEARANCE = 6

type Anchor = { el: HTMLElement; y: number }

type Curve = { y: number; offset: number }

function makePath(end: number, curves: Curve[], halfHeight: number) {
  let path = 'M0 0'
  for (const { y, offset } of curves) {
    const h = halfHeight
    path += ` V${y - h} C0 ${y - h / 2} ${offset} ${y - h / 2} ${offset} ${y}`
    path += ` C${offset} ${y + h / 2} 0 ${y + h / 2} 0 ${y + h}`
  }
  return `${path} V${end}`
}

export function GoldenThread({ children }: { children: ReactNode }) {
  const zoneRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const railRef = useRef<SVGGElement>(null)
  const baseRef = useRef<SVGPathElement>(null)
  const glowRef = useRef<SVGPathElement>(null)
  const lineRef = useRef<SVGPathElement>(null)
  const clipRef = useRef<SVGRectElement>(null)
  const headRef = useRef<SVGGElement>(null)
  const id = useId()

  useEffect(() => {
    const zone = zoneRef.current
    const svg = svgRef.current
    const rail = railRef.current
    const base = baseRef.current
    const glow = glowRef.current
    const line = lineRef.current
    const clip = clipRef.current
    const head = headRef.current
    if (!zone || !svg || !rail || !base || !glow || !line || !clip || !head) return

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let anchors: Anchor[] = []
    let frame = 0
    let dirty = true
    let active = true
    let gutter = 0
    let end = 0
    let length = 0

    const measure = () => {
      for (const { el } of anchors) el.removeAttribute('data-thread-on')
      const bounds = zone.getBoundingClientRect()
      const labels = Array.from(zone.querySelectorAll<HTMLElement>('[data-thread]'))
        .filter((el) => el.offsetParent !== null)
        .map((el) => {
          const rect = el.getBoundingClientRect()
          const transform = new DOMMatrixReadOnly(getComputedStyle(el).transform)
          const finish = el.dataset.thread === 'end'
          const y = (finish ? rect.bottom : rect.top + rect.height / 2) - bounds.top - transform.m42
          return { el, y, finish, x: rect.right - bounds.left }
        })
      const width = zone.clientWidth
      const right = Math.max(width * 0.8, ...labels.filter(({ finish }) => !finish).map(({ x }) => x))
      gutter = Math.min(width - EDGE_CLEARANCE - MIN_CURVE_WIDTH, right + Math.min(38, (width - right) / 2))
      const finish = labels.find((label) => label.finish)
      end = Math.max(0, Math.min(zone.clientHeight - 12, finish ? finish.y + 20 : zone.clientHeight - 20))
      anchors = labels.filter(({ y }) => y >= 0 && y <= end)
      const curves: Curve[] = []
      const halfHeight = Math.max(65, Math.min(115, window.innerHeight * 0.14))
      for (const { x, y, finish: isFinish } of labels.sort((a, b) => a.y - b.y)) {
        if (isFinish || y < halfHeight || y + halfHeight > end ||
            y - (curves.at(-1)?.y ?? -Infinity) < 2 * halfHeight) continue

        // Use the space beside the heading. On narrow screens the bend can point into the outer gutter.
        const inward = Math.min(MAX_CURVE_WIDTH, gutter - x - EDGE_CLEARANCE)
        const outward = Math.min(MAX_CURVE_WIDTH, width - gutter - EDGE_CLEARANCE)
        curves.push({ y, offset: inward >= MIN_CURVE_WIDTH ? -inward : outward })
      }

      const d = makePath(end, curves, halfHeight)
      for (const path of [base, glow, line]) path.setAttribute('d', d)
      length = base.getTotalLength()
    }

    const update = () => {
      frame = 0
      if (dirty) {
        dirty = false
        measure()
      }
      const bounds = zone.getBoundingClientRect()
      const depth = motion.matches ? end : window.innerHeight * TIP - bounds.top
      const clamped = Math.max(0, Math.min(end, depth))
      svg.style.visibility = bounds.top + end > 0 && bounds.top < window.innerHeight ? 'visible' : 'hidden'
      rail.setAttribute('transform', `translate(${bounds.left + gutter} ${bounds.top})`)
      clip.setAttribute('height', String(clamped + 3))
      const showHead = !motion.matches && depth >= 0 && depth <= end && length > 0
      head.style.visibility = showHead ? 'visible' : 'hidden'
      if (showHead) {
        // Y is monotonic along the path. Find its X at the viewport anchor, with no easing or scroll catch-up.
        let from = 0
        let to = length
        while (to - from > 0.05) {
          const middle = (from + to) / 2
          if (base.getPointAtLength(middle).y < clamped) from = middle
          else to = middle
        }
        const { x } = base.getPointAtLength((from + to) / 2)
        head.setAttribute('transform', `translate(${bounds.left + gutter + x} ${window.innerHeight * TIP})`)
      }
      for (const { el, y } of anchors) el.toggleAttribute('data-thread-on', clamped >= y)
    }
    const schedule = () => {
      if (active && !frame) frame = requestAnimationFrame(update)
    }
    const rebuild = () => {
      dirty = true
      schedule()
    }
    update()
    const observer = new ResizeObserver(rebuild)
    observer.observe(zone)
    void document.fonts?.ready.then(rebuild)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', rebuild)
    motion.addEventListener('change', rebuild)

    return () => {
      active = false
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', rebuild)
      motion.removeEventListener('change', rebuild)
      cancelAnimationFrame(frame)
      for (const { el } of anchors) el.removeAttribute('data-thread-on')
    }
  }, [])

  return (
    <div ref={zoneRef} className="thread-zone">
      <svg ref={svgRef} aria-hidden className="thread-svg">
        <defs>
          <clipPath id={`${id}-fill`}><rect ref={clipRef} x="-32" y="-3" width="64" /></clipPath>
          <radialGradient id={`${id}-halo`}>
            <stop offset="0" stopColor="var(--nk-cream)" stopOpacity="0.8" />
            <stop offset="0.35" stopColor="var(--nk-gold)" stopOpacity="0.38" />
            <stop offset="1" stopColor="var(--nk-gold)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g ref={railRef}>
          <path ref={baseRef} className="thread-base" />
          <g clipPath={`url(#${id}-fill)`}>
            <path ref={glowRef} className="thread-glow" />
            <path ref={lineRef} className="thread-line" />
          </g>
        </g>
        <g ref={headRef} className="thread-head" style={{ visibility: 'hidden' }}>
          <circle r="12" fill={`url(#${id}-halo)`} />
          <circle r="2.5" className="thread-head-core" />
        </g>
      </svg>
      {children}
    </div>
  )
}
