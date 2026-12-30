'use client'

import { useEffect, useState } from 'react'
import { Holiday } from '@/components/effects/Holiday'
import { activeHoliday, type Holiday as HolidayData } from '@/lib/holidays'
import type { SiteSetting } from '@/payload-types'

type Props = {
  holidays: SiteSetting['holidays']
  enabled: boolean
  closeLabel: string
}

/**
 * Decides, on the client, whether an occasion is running today.
 *
 * The occasion depends on today's date in Tehran, so it is kept out of the server
 * render (a page rendered before midnight would otherwise keep showing the wrong
 * greeting). The server and first client render produce nothing, so there is no
 * hydration mismatch. Re-checked when the tab regains focus and once a minute, so
 * a page left open across the Persian-calendar day boundary updates on its own.
 */
export function HolidayGate({ holidays, enabled, closeLabel }: Props) {
  return enabled ? <ActiveHolidayGate holidays={holidays} closeLabel={closeLabel} /> : null
}

function ActiveHolidayGate({ holidays, closeLabel }: Omit<Props, 'enabled'>) {
  const [today, setToday] = useState<HolidayData | null>(null)

  useEffect(() => {
    const check = () => setToday(activeHoliday(holidays))
    const initialCheck = window.setTimeout(check, 0)
    const onVisible = () => {
      if (document.visibilityState === 'visible') check()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', check)
    const timer = window.setInterval(check, 60_000)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', check)
      window.clearTimeout(initialCheck)
      window.clearInterval(timer)
    }
  }, [holidays])

  if (!today) return null
  return <Holiday name={today.name} greeting={today.greeting} look={today.look} link={today.link} closeLabel={closeLabel} />
}