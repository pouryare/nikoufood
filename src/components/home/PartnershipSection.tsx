import type { CSSProperties } from 'react'
import Link from 'next/link'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { Icon, iconName } from '@/components/ui/Icon'
import { getPartnershipPage, getRepresentationPage, getUi } from '@/lib/cms'

type Card = { id?: string | null; title?: string | null; text?: string | null; icon?: string | null }

type Props = {
  head: { eyebrow?: string | null; title?: string | null; text?: string | null; enabled?: boolean | null }
}

/**
 * Partnership & representation highlights on the home page. The cards are not duplicated content:
 * they are read from the «همکاری با ما» (audiences, benefits) and «جذب نمایندگی» (requirements)
 * globals — the same source the /contact tabs use.
 */
export async function PartnershipSection({ head }: Props) {
  const [partnership, representation, ui] = await Promise.all([
    getPartnershipPage(),
    getRepresentationPage(),
    getUi(),
  ])

  const columns = [
    { key: 'audiences', label: ui.contact.partnershipTab, items: (partnership.audiences ?? []) as Card[] },
    { key: 'benefits', label: 'مزایای همکاری', items: (partnership.benefits ?? []) as Card[] },
    { key: 'requirements', label: ui.contact.representationTab, items: (representation.requirements ?? []) as Card[] },
  ]
    .map((column) => ({ ...column, cards: column.items.filter((item) => item.title) }))
    .filter((column) => column.cards.length > 0)

  if (head.enabled === false || columns.length === 0) return null

  return (
    <section className="section-y" data-mood="partnership">
      <div className="wrap">
        <SectionHeading eyebrow={head.eyebrow} title={head.title} text={head.text} />

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {columns.map((column) => (
            <div key={column.key} className="panel partner-col p-6" data-reveal>
              <h3 className="text-small font-bold text-gold">{column.label}</h3>
              <ul className="mt-5 grid gap-5">
                {column.cards.map((card, i) => {
                  const icon = iconName(card.icon)
                  return (
                    <li key={card.id ?? card.title} data-reveal style={{ '--i': i % 6 } as CSSProperties} className="flex items-start gap-3">
                      {icon ? (
                        <span aria-hidden className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full border border-gold/40 text-gold">
                          <Icon name={icon} size={18} />
                        </span>
                      ) : null}
                      <div className="min-w-0">
                        <p className="font-bold">{card.title}</p>
                        {card.text ? <p className="mt-1 text-small text-muted">{card.text}</p> : null}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            prefetch={false}
            href="/contact"
            className="inline-flex items-center rounded-full border border-gold bg-gold/15 px-5 py-2 text-small font-bold text-gold"
          >
            {ui.contact.partnershipTab}
          </Link>
          <Link
            prefetch={false}
            href="/contact?type=representation"
            className="inline-flex items-center rounded-full border border-border px-5 py-2 text-small font-bold text-muted transition-colors hover:border-gold/60 hover:text-gold"
          >
            {ui.contact.representationTab}
          </Link>
        </div>
      </div>
    </section>
  )
}