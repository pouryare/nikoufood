import { ChatSection } from '@/components/chat/ChatSection'
import { GoldenThread } from '@/components/effects/GoldenThread'
import { BrandsSection } from '@/components/home/BrandsSection'
import { ButterJourney } from '@/components/home/ButterJourney'
import { FinderSection } from '@/components/home/FinderSection'
import { Hero } from '@/components/home/Hero'
import { IdleScrollHint } from '@/components/home/IdleScrollHint'
import { IntroSection } from '@/components/home/IntroSection'
import { KitchenDaySection } from '@/components/home/KitchenDaySection'
import { MeltStep } from '@/components/home/MeltStep'
import { NetworkSection } from '@/components/home/NetworkSection'
import { PartnershipSection } from '@/components/home/PartnershipSection'
import { ProductsSection } from '@/components/home/ProductsSection'
import { MapMark, SectionMap } from '@/components/home/SectionMap'
import { SheetStack } from '@/components/home/SheetStack'
import { SizesSection } from '@/components/home/SizesSection'
import { TableSection } from '@/components/home/TableSection'
import { TrustSection } from '@/components/home/TrustSection'
import { isFilmArt } from '@/components/home/FilmArt'
import { OriginFilm, type FilmScene, type FilmSide } from '@/components/home/OriginFilm'
import { JsonLd } from '@/components/seo/JsonLd'
import { CtaBand } from '@/components/ui/CtaBand'
import { getFaqChat, getHomePage, getSiteSettings, getTheme, getUi, mediaOf, related } from '@/lib/cms'
import { effectsOf } from '@/lib/effects'
import { BUTTER_STOPS, FINDER_TEXTS, KITCHEN_TEXTS, MELT_LINE, ROUTE_STEPS, SIZES_TEXTS, TABLE_TEXTS, TRUST_BIG_WORD } from '@/lib/home-defaults'
import { CHAT_TEXTS } from '@/lib/chat-defaults'
import { iconName, type IconName } from '@/components/ui/Icon'
import { videoLd } from '@/lib/jsonld'
import type { Media } from '@/payload-types'
import { themeColors } from '@/lib/theme'

import { pageMetadata } from '@/lib/seo'

export async function generateMetadata() {
  const home = await getHomePage()
  const title = 'خرید عمده کره تک‌نفره رستورانی و کره فله | نیکو اعتماد'
  const description = 'خرید عمده کره گیاهی تک‌نفره و کره فله گیاهی و حیوانی برای رستوران‌ها، کترینگ‌ها و هتل‌ها. استعلام قیمت و شرایط پخش محصولات آلانیک، پاک‌خواه و خرسند.'
  // The CMS already stores the former defaults. Keep intentional editorial overrides.
  const storedTitle = home.meta?.title?.trim()
  const storedDescription = home.meta?.description?.trim()
  const seoTitle = storedTitle && storedTitle !== 'نیکو اعتماد | کرهٔ تک‌نفرهٔ رستورانی و کرهٔ فله‌ای' ? storedTitle : title
  const seoDescription = storedDescription && storedDescription !== 'تأمین و پخش عمدهٔ کرهٔ تک‌نفره برای سرو کنار چلوکباب و کرهٔ فله‌ای برای رستوران‌ها، کبابی‌ها و مراکز تهیهٔ غذا.' ? storedDescription : description
  const meta = await pageMetadata({ path: '/', title: seoTitle, description: seoDescription, image: home.meta?.image })
  return { ...meta, title: { absolute: typeof meta.title === 'string' ? meta.title : seoTitle } }
}

export default async function HomePage() {
  const [home, settings, theme, ui, chat] = await Promise.all([
    getHomePage(),
    getSiteSettings(),
    getTheme(),
    getUi(),
    getFaqChat(),
  ])
  const colors = themeColors(theme)
  const hero = home.hero ?? {}
  const film = home.film ?? {}
  const variant = film.activeVersion === 'first' ? film.first : film.activeVersion === 'second' ? film.second : null
  const variantVideo = mediaOf(variant?.video)
  const variantMobile = mediaOf(variant?.videoMobile)
  const chapters = (variant?.chapters ?? []).filter((chapter) => chapter.label.trim())
  const useVariant = Boolean((variantVideo || variantMobile) && chapters.length)
  const starts = chapters.map((chapter) => (chapter.startPercent ?? -100) / 100)
  const chapterStarts = useVariant && starts[0] === 0 && starts.every((start, i) => start < 1 && (i === 0 || start > starts[i - 1]))
    ? starts
    : undefined

  const side = (
    value: NonNullable<NonNullable<typeof film.scenes>[number]['single']> | undefined,
  ): FilmSide => {
    const video = mediaOf(value?.video)
    const videoMobile = mediaOf(value?.videoMobile)
    return {
      title: value?.title,
      text: value?.text,
      image: mediaOf(value?.image),
      imageMobile: mediaOf(value?.imageMobile),
      video: video ? { url: video.url } : null,
      videoMobile: videoMobile ? { url: videoMobile.url } : null,
      art: isFilmArt(value?.art) ? value.art : null,
    }
  }
  const scenes: FilmScene[] = useVariant
    ? chapters.map((chapter) => ({ layout: 'single', kicker: chapter.label, side: {} }))
    : (film.scenes ?? []).map((scene) => {
    const sound = scene.sound && scene.sound !== 'none' ? scene.sound : null
    return scene.layout === 'split'
      ? {
          layout: 'split',
          kicker: scene.kicker,
          sound,
          plant: side(scene.plant),
          animal: side(scene.animal),
        }
      : { layout: 'single', kicker: scene.kicker, sound, side: side(scene.single) }
  })
  const filmVideo = useVariant ? variantVideo : mediaOf(film.video)
  const filmVideoMobile = useVariant ? variantMobile : mediaOf(film.videoMobile)
  const filmCaptionSettings = useVariant && variant
    ? {
        caption: variant.caption ?? 'روی یک پیشخوان، روغن و شیر از دو مسیر به دو قالب کره می‌رسند.',
        captionEnabled: variant.captionEnabled,
        captionAlign: variant.captionAlign,
        captionSize: variant.captionSize,
        vignette: variant.vignette,
      }
    : {
        caption: film.caption ?? 'روی یک پیشخوان، روغن و شیر از دو مسیر به دو قالب کره می‌رسند.',
        captionEnabled: film.captionEnabled,
        captionAlign: film.captionAlign,
        captionSize: film.captionSize,
        vignette: film.vignette,
      }
  const melt = home.melt ?? {}
  const meltVideo = mediaOf(melt.video) ?? mediaOf(melt.videoMobile)
  const meltVideoMobile = mediaOf(melt.videoMobile)
  const fx = effectsOf(settings)
  const videos = new Map<string, ReturnType<typeof videoLd>>()
  const describeVideo = (media: number | Media | null | undefined, title: string, description?: string | null, poster?: string | null) => {
    const video = related(media)
    if (!video?.url || videos.has(video.url)) return
    videos.set(video.url, videoLd({
      name: video.alt?.trim() || title,
      contentUrl: video.url,
      description: video.caption?.trim() || description,
      thumbnailUrl: poster || video.thumbnailURL,
      uploadDate: video.createdAt,
    }))
  }
  if (melt.enabled !== false && meltVideo) {
    describeVideo(mediaOf(melt.video) ? melt.video : melt.videoMobile, 'ذوب شدن کره روی برنج', melt.line ?? MELT_LINE)
  }
  if (film.enabled !== false && scenes.length) {
    const intro = useVariant ? variant?.intro : film.intro
    if (filmVideo || filmVideoMobile) {
      const source = useVariant ? variant : film
      describeVideo(filmVideo ? source?.video : source?.videoMobile, film.eyebrow || 'از مزرعه تا سفره', intro)
    } else {
      for (const scene of film.scenes ?? []) {
        const sides = scene.layout === 'split' ? [scene.plant, scene.animal] : [scene.single]
        for (const side of sides) {
          const poster = mediaOf(side?.image) ?? mediaOf(side?.imageMobile)
          describeVideo(mediaOf(side?.video) ? side?.video : side?.videoMobile, side?.title || scene.kicker, side?.text, poster?.url)
        }
      }
    }
  }

  // The travelling butter: which stops are used (all of them until the editor chooses), in page order.
  // In `pat` hero mode the big 3D pat IS the traveller before its journey, so the small
  // traveller's hero stop is dropped and its journey starts at the intro instead.
  const patHero = home.hero?.butterVariant === 'pat'
  const chosenStops = home.butter?.stops?.length ? home.butter.stops : [...BUTTER_STOPS]
  const butterStops = fx.travellingButter
    ? BUTTER_STOPS.filter((stop) => chosenStops.includes(stop) && !(patHero && stop === 'hero'))
    : []
  const stopAt = (name: (typeof BUTTER_STOPS)[number]) => butterStops.includes(name)
  // Continuous journey (locked spec): one butter from the hero to the intro stop. In pat mode the
  // 3D pat shrinks fully away (takeover) while the travelling SVG pat arcs out from it; in curl
  // mode the CMS curlJourney switch decides whether the curl melts into that arc or journeys are off.
  const butterCfg = home.butter ?? {}
  const curlJourneyOff = home.hero?.butterVariant !== 'pat' && butterCfg.curlJourney === 'off'
  const continuousJourney = butterCfg.continuousJourney !== false && !curlJourneyOff && stopAt('intro')
  const heroTakeover = continuousJourney && patHero

  // The golden route takes its middle steps from the two distribution cards until its own steps are filled in.
  const dist = home.distribution ?? {}
  const ownSteps = (dist.steps ?? []).filter((step) => step.title)
  const routeSteps = (
    ownSteps.length
      ? ownSteps
      : ROUTE_STEPS.map((step, i) =>
          i === 1 && dist.tehranTitle
            ? { ...step, title: dist.tehranTitle, text: dist.tehranText }
            : i === 2 && dist.provincesTitle
              ? { ...step, title: dist.provincesTitle, text: dist.provincesText }
              : step,
        )
  ).map((step) => ({
    title: step.title,
    text: step.text,
    short: step.short,
    icon: iconName(step.icon),
  }))
  const finderOn = home.finder?.enabled !== false
  const trustWord =
    home.trust?.bigWord ?? (home.trust?.title?.includes(TRUST_BIG_WORD) ? TRUST_BIG_WORD : null)

  // The page map: a mark where each section starts, named after the section's small title.
  const mark = (label: string | null | undefined, icon: IconName) =>
    fx.sectionMap ? <MapMark label={label} icon={icon} /> : null
  const tableOn = home.table?.enabled !== false
  const table = <TableSection table={home.table ?? {}} butterStop={stopAt('table')} nooshJan={fx.nooshJan} />
  const brands = <BrandsSection head={home.brands ?? {}} mark={mark(home.brands?.eyebrow || home.brands?.title, 'award')} />

  const portfolioSheets = (
    <>
      {brands}
      <div>
        {mark(home.products?.eyebrow || home.products?.title, 'box')}
        <ProductsSection
          head={home.products ?? {}}
          ctaLabel={home.products?.ctaLabel}
          // The market finder below shows the same markets as a big list, so the moving band steps aside for it.
          showMarkets={home.products?.showMarkets !== false && !finderOn}
          showroom={fx.showroom}
        />
      </div>
    </>
  )

  const story = (
    <>
      <div id="brand-portfolio">
        {fx.sheetStack ? <SheetStack>{portfolioSheets}</SheetStack> : portfolioSheets}
        {home.sizes?.enabled !== false ? mark(home.sizes?.title || SIZES_TEXTS.title, 'grid') : null}
        <SizesSection sizes={home.sizes ?? {}} butterStop={stopAt('sizes')} />
      </div>
      <div id="product-journey">
        {videos.size ? <JsonLd data={Array.from(videos.values())} /> : null}
        {/* The melt shows only once its clip has been uploaded in the CMS. */}
        {melt.enabled !== false && meltVideo ? (
          <div data-butter-hide="">
            <MeltStep
              video={{ url: meltVideo.url }}
              videoMobile={
                meltVideoMobile && meltVideoMobile.url !== meltVideo.url
                  ? { url: meltVideoMobile.url }
                  : null
              }
              line={melt.line ?? MELT_LINE}
            />
          </div>
        ) : null}
        {film.enabled !== false && scenes.length > 0 ? (
          <div data-butter-hide="">
            {mark(useVariant ? filmCaptionSettings.caption : film.eyebrow || filmCaptionSettings.caption, 'leaf')}
            <OriginFilm
              eyebrow={useVariant ? undefined : film.eyebrow}
              intro={useVariant ? variant?.intro : film.intro}
              caption={filmCaptionSettings.caption}
              captionEnabled={filmCaptionSettings.captionEnabled}
              captionAlign={filmCaptionSettings.captionAlign}
              captionSize={filmCaptionSettings.captionSize}
              vignette={filmCaptionSettings.vignette}
              plantLabel={film.plantLabel}
              animalLabel={film.animalLabel}
              film={filmVideo}
              filmMobile={filmVideoMobile}
              scenes={scenes}
              chapterStarts={chapterStarts}
              containFilm={useVariant}
              directScroll
            />
          </div>
        ) : null}
      </div>
      <div id="product-experience">
        {finderOn ? mark(home.finder?.title || FINDER_TEXTS.title, 'store') : null}
        <FinderSection finder={home.finder ?? {}} butterStop={stopAt('finder')} />
        {home.kitchenDay?.enabled !== false ? mark(home.kitchenDay?.eyebrow || KITCHEN_TEXTS.eyebrow, 'sun') : null}
        <KitchenDaySection day={home.kitchenDay ?? {}} />
        {tableOn ? mark(home.table?.eyebrow || TABLE_TEXTS.eyebrow, 'utensils') : null}
        {table}
      </div>
      <div id="business-capabilities">
        {mark(home.trust?.eyebrow || home.trust?.title, 'shield')}
        <TrustSection
          head={home.trust ?? {}}
          items={home.trust?.items}
          bigWord={trustWord}
          bento={fx.bento}
        />
        {mark(dist.eyebrow || dist.title, 'truck')}
        <NetworkSection
          head={dist}
          tehranCards={[
            { title: 'تهران: نیکو اعتماد', text: dist.tehranText ?? 'در تهران، محصولات نیکو اعتماد به‌صورت مستقیم توسط خود شرکت نیکو اعتماد توزیع می‌شوند.' },
          ]}
          others={{ title: dist.provincesTitle, text: dist.provincesText }}
          cta={{ label: home.map?.ctaLabel, href: '/network' }}
          route={
            dist.routeEnabled !== false
              ? {
                  steps: routeSteps,
                  label: dist.title || ROUTE_STEPS.map((step) => step.short).join('، '),
                }
              : null
          }
        />
        {home.partnership?.enabled !== false ? mark(home.partnership?.eyebrow || home.partnership?.title, 'handshake') : null}
        <PartnershipSection head={home.partnership ?? {}} />
      </div>
      <div id="conversion">
        {chat.onHome !== false ? mark(chat.eyebrow || CHAT_TEXTS.eyebrow, 'chat') : null}
        <ChatSection place="home" />
        <CtaBand
          title={home.finalCta?.title}
          text={home.finalCta?.text}
          actions={[home.finalCta?.primary, home.finalCta?.secondary, home.finalCta?.tertiary]}
        />
      </div>
    </>
  )

  return (
    <div className="contents" data-home-motion="playful">
      <div id="company-identity">
        {mark(ui.touches.mapStart, 'home')}
        <Hero
          words={[hero.wordTop || '', hero.wordMiddle || '', hero.wordBottom || '']}
          subtitle={hero.subtitle}
          primaryCta={hero.primaryCta}
          secondaryCta={hero.secondaryCta}
          image={mediaOf(hero.image)}
          butterVariant={hero.butterVariant ?? undefined}
          puddleShow={hero.puddleShow === true}
          takeover={heroTakeover}
          enable3D={settings.enable3D !== false}
          scrollHint={ui.common.scrollHint}
          accentFrom={colors.logoFrom}
          accentTo={colors.logoTo}
          butterStop={stopAt('hero')}
        />
        {mark(home.intro?.eyebrow || home.intro?.title, 'sparkle')}
        <IntroSection
          {...(home.intro ?? {})}
          wordLight={fx.wordLight}
          rollingNumbers={fx.rollingNumbers}
          butterStop={stopAt('intro')}
        />
      </div>
      {fx.goldenThread ? <GoldenThread>{story}</GoldenThread> : story}
      {butterStops.length ? <ButterJourney stops={butterStops} tuckAway={!fx.butterEverywhere} continuous={continuousJourney} overlapMode={butterCfg.overlapMode ?? 'gutter'} gapMode={butterCfg.gapMode ?? 'overlay'} curlOrigin={!patHero} /> : null}
      {fx.sectionMap ? <SectionMap labels={{ mapLabel: ui.touches.mapLabel }} /> : null}
      <IdleScrollHint />
    </div>
  )
}
