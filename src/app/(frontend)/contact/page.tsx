import type { CSSProperties } from 'react'
import { CtaBand } from '@/components/ui/CtaBand'
import { LeadForm } from '@/components/forms/LeadForm'
import { NeedsCalculator } from '@/components/products/NeedsCalculator'
import { FeatureRows } from '@/components/ui/FeatureRows'
import { Icon, iconName } from '@/components/ui/Icon'
import { PageHeader } from '@/components/ui/PageHeader'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { calcHeading, calcProducts } from '@/lib/calculator'
import {
  getPartnershipPage,
  getProducts,
  getProvinces,
  getRepresentationPage,
  getSiteSettings,
  getUi,
} from '@/lib/cms'
import { pageMetadata } from '@/lib/seo'
import { contactLd } from '@/lib/jsonld'
import { JsonLd } from '@/components/seo/JsonLd'

// The two former pages (partnership + representation) now live here as two tabs.
// `?type=` picks the tab; anything other than "representation" falls back to "partnership".
type Search = Promise<{ type?: string; province?: string; estimate?: string | string[]; product?: string | string[] }>

type Tab = 'partnership' | 'representation'

export async function generateMetadata({ searchParams }: { searchParams: Search }) {
  const params = await searchParams
  const tab: Tab = params.type === 'representation' ? 'representation' : 'partnership'
  const page = tab === 'representation' ? await getRepresentationPage() : await getPartnershipPage()
  return pageMetadata({ title: page.header?.title, description: page.header?.intro, path: '/contact', meta: page.meta })
}

export default async function ContactPage({ searchParams }: { searchParams: Search }) {
  const params = await searchParams
  const tab: Tab = params.type === 'representation' ? 'representation' : 'partnership'
  const [partnership, representation, ui, settings, products, provinces] = await Promise.all([
    getPartnershipPage(),
    getRepresentationPage(),
    getUi(),
    getSiteSettings(),
    getProducts(),
    getProvinces(),
  ])

  const page = tab === 'representation' ? representation : partnership
  const header = page.header
  // A calculator estimate or a published product can start the purchase request.
  const estimate = typeof params.estimate === 'string' ? params.estimate.slice(0, 600) : undefined
  const product = typeof params.product === 'string' ? products.find((item) => item.slug === params.product) : undefined
  const initialMessage = estimate || (product ? `درخواست خرید عمدهٔ ${product.name}\nمقدار موردنیاز: ` : undefined)

  return (
    <>
      <JsonLd data={contactLd({ path: '/contact', name: header?.title })} />
      <PageHeader
        eyebrow={header?.eyebrow}
        title={header?.title ?? ''}
        intro={header?.intro}
        homeLabel={ui.common.home}
        trail={[{ name: header?.eyebrow || header?.title || '', path: '/contact' }]}
      />

      {/* The tab switch: two links that keep the visitor on this page and just change ?type=. */}
      <nav className="wrap pb-10" aria-label="نوع درخواست">
        <ul className="flex flex-wrap gap-3">
          {([
            { type: 'partnership', label: ui.contact.partnershipTab, href: '/contact' },
            { type: 'representation', label: ui.contact.representationTab, href: '/contact?type=representation' },
          ] as const).map((t) => {
            const active = t.type === tab
            return (
              <li key={t.type}>
                <a
                  href={t.href}
                  aria-current={active ? 'page' : undefined}
                  className={
                    active
                      ? 'inline-flex items-center rounded-full border border-gold bg-gold/15 px-5 py-2 text-small font-bold text-gold'
                      : 'inline-flex items-center rounded-full border border-border px-5 py-2 text-small font-bold text-muted transition-colors hover:border-gold/60 hover:text-gold'
                  }
                >
                  {t.label}
                </a>
              </li>
            )
          })}
        </ul>
      </nav>

      <div key={tab} className="tabwipe">
        {tab === 'partnership' ? (
          <Partnership
            page={partnership}
            estimate={initialMessage}
            ui={ui}
            products={products}
            calculatorOn={settings.needsCalculator !== false}
          />
        ) : (
          <Representation page={representation} ui={ui} provinces={provinces} wanted={params.province} />
        )}
      </div>
    </>
  )
}

type Ui = Awaited<ReturnType<typeof getUi>>

function Partnership({
  page,
  estimate,
  ui,
  products,
  calculatorOn,
}: {
  page: Awaited<ReturnType<typeof getPartnershipPage>>
  estimate?: string
  ui: Ui
  products: Awaited<ReturnType<typeof getProducts>>
  calculatorOn: boolean
}) {
  const audiences = (page.audiences ?? []).filter((a) => a.title)
  const benefits = (page.benefits ?? []).filter((b) => b.title)
  const types = (page.businessTypes ?? []).map((t) => t.label).filter(Boolean)
  const calc = calculatorOn ? calcProducts(products) : []
  const calcHead = calcHeading(page.calculator)

  return (
    <>
      {audiences.length ? (
        <section className="pb-16">
          <div className="wrap">
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {audiences.map((a, i) => (
                <li key={a.id ?? a.title} data-reveal style={{ '--i': i } as CSSProperties} className="panel p-6">
                  <span className="grid size-11 place-items-center rounded-full border border-gold/40 text-gold">
                    <Icon name={iconName(a.icon) ?? 'building'} size={20} />
                  </span>
                  <h3 className="mt-5 text-[1.15rem] font-bold">{a.title}</h3>
                  {a.text ? <p className="mt-2 text-small text-muted">{a.text}</p> : null}
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {calc.length ? (
        <section id="calculator" className="pb-20">
          <div className="wrap">
            <SectionHeading eyebrow={calcHead.eyebrow} title={calcHead.title} text={calcHead.text} />
            <div className="mt-10" data-reveal>
              <NeedsCalculator products={calc} labels={ui.calculator} sendTo="form" />
            </div>
          </div>
        </section>
      ) : null}

      <section id="form" className="pb-24">
        <div className="wrap grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7" data-reveal>
            <LeadForm
              initialMessage={estimate}
              type="partnership"
              fields={['fullName', 'mobile', 'company', 'businessType', 'email', 'message']}
              businessTypes={types as string[]}
              sourcePage="/contact"
              labels={ui.forms}
              copy={page.form ?? {}}
            />
          </div>
          <div className="lg:col-span-5">
            <FeatureRows items={benefits.map((b) => ({ id: b.id, title: b.title!, text: b.text, icon: b.icon }))} />
          </div>
        </div>
      </section>
    </>
  )
}

function Representation({
  page,
  ui,
  provinces,
  wanted,
}: {
  page: Awaited<ReturnType<typeof getRepresentationPage>>
  ui: Ui
  provinces: Awaited<ReturnType<typeof getProvinces>>
  wanted?: string
}) {
  const requirements = (page.requirements ?? []).filter((r) => r.title)
  const process = (page.process ?? []).filter((r) => r.title)
  const wantedProvince = provinces.find((p) => p.slug === wanted)?.slug

  return (
    <section className="pb-24">
      <div className="wrap grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7" data-reveal>
          <LeadForm
            type="representative"
            fields={['fullName', 'mobile', 'province']}
            provinces={provinces.map((p) => ({ slug: p.slug, name: p.name }))}
            defaultProvince={wantedProvince}
            sourcePage="/contact"
            labels={ui.forms}
            copy={page.form ?? {}}
          />
        </div>
        <div className="grid content-start gap-12 lg:col-span-5">
          {requirements.length ? (
            <div>
              <h2 className="text-h3" data-reveal>
                {ui.products.features}
              </h2>
              <div className="mt-4">
                <FeatureRows items={requirements.map((r) => ({ id: r.id, title: r.title!, text: r.text, icon: r.icon }))} />
              </div>
            </div>
          ) : null}
          {process.length ? (
            <div>
              <FeatureRows items={process.map((r) => ({ id: r.id, title: r.title!, text: r.text, icon: r.icon }))} />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}