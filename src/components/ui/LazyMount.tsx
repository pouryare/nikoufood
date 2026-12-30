'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

type Props = {
  children: ReactNode
  /** Keep this much height (CSS length) before the content mounts, so nothing jumps. */
  minHeight?: string
  /** How far ahead of the viewport to start loading (e.g. "200px"). */
  rootMargin?: string
  className?: string
}

/**
 * Mounts its children only once they are close to the viewport. Used for heavy,
 * below-the-fold widgets (canvas toys, 3D packs) so their large images and scripts
 * are not downloaded on the initial load — they arrive as the visitor scrolls to them.
 * The placeholder keeps the final height, so the page does not shift when they appear.
 */
export function LazyMount({ children, minHeight, rootMargin = '200px', className }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    if (shown) return
    const el = host.current
    if (!el) return
    // No observer support (very old browsers): just show it.
    if (typeof IntersectionObserver !== 'function') {
      const fallback = window.setTimeout(() => setShown(true), 0)
      return () => window.clearTimeout(fallback)
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true)
          io.disconnect()
        }
      },
      { rootMargin },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [shown, rootMargin])

  return (
    <div ref={host} className={className} style={!shown && minHeight ? { minHeight } : undefined}>
      {shown ? children : null}
    </div>
  )
}