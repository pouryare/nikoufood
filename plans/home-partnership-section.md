# Plan: Surface Partnership & Representation highlights on the home page

## Goal
Bring the partnership/representation highlights (audiences, benefits, requirements) onto the
home page as a single new section, so visitors see them without opening `/contact`. Content is
**not duplicated** — it is read from the existing `partnership-page` and `representation-page`
globals, which stay the single source of truth (editable in the CMS once).

## Data sources (already exist, no new content entry needed)
- `getPartnershipPage()` → `audiences[]` (title/text/icon), `benefits[]` (title/text/icon)
- `getRepresentationPage()` → `requirements[]` (title/text/icon), `process[]` (title/text/icon)

## New CMS control (HomePage global)
Add one `sectionHeadField('partnership', 'بخش همکاری و نمایندگی')` group to
[`src/globals/Pages.ts`](src/globals/Pages.ts:70) HomePage, with an `enabled` checkbox
(default true) so the editor can hide the section and edit its eyebrow/title/text.
This is the only schema change; it needs a small migration (add `partnership` columns to the
`home_page` table) since prod runs `push:false`.

## New component
`src/components/home/PartnershipSection.tsx` (server component, async):
- Reads `getPartnershipPage()`, `getRepresentationPage()`, `getUi()`.
- Renders `<section data-mood="partnership">` with `SectionHeading` (from the home `partnership` group).
- Three columns of cards (responsive grid), each card = icon + title + text, reusing the
  `cardsField` shape already stored:
  - «مخاطبان همکاری» ← partnership.audiences
  - «مزایای همکاری» ← partnership.benefits
  - «شرایط نمایندگی» ← representation.requirements
- A `CtaBand`-style pair of buttons at the end: «همکاری با ما» → `/contact`,
  «درخواست نمایندگی» → `/contact?type=representation` (labels from `ui`).
- Returns `null` when the section is disabled or all three lists are empty.

## Wire into the home page
In [`src/app/(frontend)/page.tsx`](src/app/(frontend)/page.tsx:118):
- Import `PartnershipSection`.
- Place it in `afterFilm`, between `TrustSection` and `ChatSection` (partnership is a trust/relationship beat).
- Add a `mark(...)` map pin with the `handshake` icon when the section map effect is on.

## Migration
`src/migrations/20261203_030000_home_partnership_section.ts`:
- `ALTER TABLE "home_page" ADD COLUMN IF NOT EXISTS "partnership_enabled" boolean DEFAULT true;`
- `... ADD COLUMN IF NOT EXISTS "partnership_eyebrow" varchar;`
- `... ADD COLUMN IF NOT EXISTS "partnership_title" varchar;`
- `... ADD COLUMN IF NOT EXISTS "partnership_text" varchar;`
- Register in [`src/migrations/index.ts`](src/migrations/index.ts:1).

## Release
- Bump `package.json` to 0.2.20.
- Branch, commit, push, PR, merge, tag `v0.2.20` → release workflow builds + sends to server.
- Apply on server with `nikou upgrade-scheduled`, then verify `/` and `/contact` return 200.

## Verification
- `tsc --noEmit` passes.
- Home page shows the new section; `/contact` tabs unchanged.
- All nav/footer links still 200.

## Notes / tradeoffs
- No content duplication: the section reuses existing globals.
- Adds 4 columns to `home_page` (one migration), consistent with prior `push:false` handling.
- The brands listing route removal (from the previous discussion) can ride in the same release.