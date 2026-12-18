'use client'

import { useEffect, useState } from 'react'

export function IdleScrollHint() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    let timer: number
    const reset = () => {
      window.clearTimeout(timer)
      setVisible(false)
      if (document.hidden) return
      timer = window.setTimeout(() => {
        const root = document.scrollingElement
        if (root && root.scrollHeight - root.scrollTop - root.clientHeight > 32) setVisible(true)
      }, 5000)
    }
    const events = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'pointermove', 'keydown'] as const
    for (const event of events) window.addEventListener(event, reset, { passive: true })
    document.addEventListener('visibilitychange', reset)
    reset()
    return () => {
      window.clearTimeout(timer)
      for (const event of events) window.removeEventListener(event, reset)
      document.removeEventListener('visibilitychange', reset)
    }
  }, [])

  return <span className="idle-scroll-hint" data-visible={visible || undefined} aria-hidden="true"><i /></span>
}
