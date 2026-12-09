import type { CSSProperties } from 'react'
import { CmsImage } from '@/components/ui/CmsImage'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { TiltCard } from '@/components/ui/TiltCard'
import { toFa } from '@/lib/format'

export type BoardMember = {
  id?: string | null
  name?: string | null
  role?: string | null
  bio?: string | null
  photo?: unknown
}

export type BoardHead = {
  eyebrow?: string | null
  title?: string | null
  text?: string | null
}

// Shown until the editor fills the «اعضای هیئت‌مدیره» list in the CMS (then they edit/replace these rows there).
const PLACEHOLDERS: BoardMember[] = [
  { id: 'placeholder-1', name: 'علی رضایی', role: 'رئیس هیئت‌مدیره' },
  { id: 'placeholder-2', name: 'محمد کریمی', role: 'نایب‌رئیس هیئت‌مدیره' },
  { id: 'placeholder-3', name: 'رضا محمدی', role: 'عضو هیئت‌مدیره' },
  { id: 'placeholder-4', name: 'حسین احمدی', role: 'عضو هیئت‌مدیره' },
]

const HEAD_DEFAULTS: Required<BoardHead> = {
  eyebrow: 'هیئت‌مدیره',
  title: 'افرادی که مسیر نیکو اعتماد را هدایت می‌کنند',
  text: 'اعضای هیئت‌مدیرهٔ نیکو اعتماد؛ پاسدار تجربهٔ سال‌ها فعالیت مجموعه و همراه تصمیم‌های امروز آن.',
}

/** First letter of the first two words, e.g. «علی رضایی» → «ع‌ر». */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '؟'
  return parts.slice(0, 2).map((w) => w.charAt(0)).join('‌')
}

/**
 * «هیئت‌مدیره»: the people behind the company, each on a portrait card that
 * leans toward the mouse and catches a gold sheen sweep on hover.
 */
export function BoardSection({ head, members }: { head?: BoardHead | null; members?: (BoardMember | null)[] | null }) {
  const list = (members ?? []).filter((m): m is BoardMember => Boolean(m?.name?.trim()))
  const people = list.length ? list : PLACEHOLDERS

  return (
    <section className="pb-[clamp(4.5rem,10vw,9.5rem)]" aria-label={head?.title || HEAD_DEFAULTS.title || undefined}>
      <div className="wrap">
        <SectionHeading
          eyebrow={head?.eyebrow || HEAD_DEFAULTS.eyebrow}
          title={head?.title || HEAD_DEFAULTS.title}
          text={head?.text || HEAD_DEFAULTS.text}
        />
        <ul className="board-grid mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {people.map((person, i) => {
            const name = person.name!.trim()
            const num = toFa(String(i + 1).padStart(2, '0'))
            return (
              <li key={person.id ?? `${name}-${i}`} data-reveal style={{ '--i': Math.min(i, 7) } as CSSProperties}>
                <TiltCard className="h-full" innerClassName="rounded-lg">
                  <figure className="panel board-card group h-full overflow-hidden">
                    <div className="board-photo relative aspect-[4/5] overflow-hidden border-b border-line/60">
                      {person.photo ? (
                        <CmsImage
                          media={person.photo}
                          alt={`${name}${person.role ? ` — ${person.role}` : ''}`}
                          fill
                          sizes="(max-width: 639px) 92vw, (max-width: 1023px) 44vw, 20rem"
                          className="object-cover"
                        />
                      ) : (
                        <div aria-hidden className="board-monogram absolute inset-0 grid place-items-center">
                          <span className="board-initials font-display">{initials(name)}</span>
                        </div>
                      )}
                      <span aria-hidden className="board-sheen" />
                      <span aria-hidden className="absolute inset-inline-start-4 top-3 z-10 font-display text-xl font-black text-cream/90 [text-shadow:0_2px_12px_rgb(0_0_0/0.6)]">
                        {num}
                      </span>
                    </div>
                    <figcaption className="p-6">
                      <h3 className="text-h3">{name}</h3>
                      {person.role ? <p className="board-role mt-2 text-small font-bold text-gold">{person.role}</p> : null}
                      {person.bio ? <p className="mt-3 line-clamp-3 text-small text-muted">{person.bio}</p> : null}
                    </figcaption>
                  </figure>
                </TiltCard>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
