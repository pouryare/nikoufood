'use client'

import Image from 'next/image'
import { useState } from 'react'
import { cn } from '@/lib/cn'
import type { MediaInfo } from '@/lib/cms'

type Props = {
  /** First picture is the main one; the rest become thumbnails. */
  images: MediaInfo[]
  name: string
  /** Packaged photo (contain) vs. full-bleed photo (cover). */
  fills?: boolean
  /** Shown when there is no real photo yet (stand-in note from the CMS). */
  standInNote?: string | null
}

/**
 * Product gallery: a large stage with a gold reading-progress hairline, and
 * thumbnails under it that swap the main picture with a soft crossfade.
 * Keyboard-friendly: thumbs are real buttons with aria-pressed.
 */
export function ProductGallery({ images, name, fills, standInNote }: Props) {
  const [active, setActive] = useState(0)
  const current = images[active] ?? images[0]

  return (
    <div>
      <div className="pd-stage relative" data-fills={fills ? '' : undefined}>
        <span aria-hidden className="pd-progress" />
        {current ? (
          <Image
            key={current.url}
            src={current.url}
            alt={current.alt || name}
            width={current.width ?? 1000}
            height={current.height ?? 1000}
            sizes="(max-width: 1023px) 92vw, 40vw"
            priority={active === 0}
            className="pd-main-img"
            style={{ objectPosition: current.focal }}
          />
        ) : null}
        {standInNote ? <p className="pd-note">{standInNote}</p> : null}
      </div>
      {images.length > 1 ? (
        <ul className="mt-4 grid grid-cols-4 gap-3">
          {images.map((m, i) => (
            <li key={m.url}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-pressed={i === active}
                aria-label={m.alt || `${name} ${i + 1}`}
                className={cn(
                  'block w-full overflow-hidden rounded-md border transition-colors duration-200',
                  i === active ? 'border-gold' : 'border-line hover:border-gold/60',
                )}
              >
                <Image
                  src={m.url}
                  alt=""
                  width={m.width ?? 400}
                  height={m.height ?? 400}
                  sizes="12vw"
                  className="aspect-square w-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
