# نیکو اعتماد (Nikoo Etemad) — corporate website

Persian, RTL-first corporate brand site built with **Next.js (App Router)**, **Payload CMS 3**, **PostgreSQL**, Tailwind CSS, GSAP, Motion and React Three Fiber.

> The repository is **private** on purpose: it contains two commercial fonts (Peyda, IRANYekanX) under `public/fonts`.

## Quick start

```bash
pnpm install
cp .env.example .env        # fill DATABASE_URL and PAYLOAD_SECRET
pnpm seed                   # starter content (only on an empty database)
pnpm dev                    # http://localhost:3000   admin: /admin
```

The first account created at `/admin` becomes the administrator. To create it from the terminal instead, run the seed with `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`.

## Where things live

| Path | What |
| --- | --- |
| `src/collections` | Products, brands, categories, provinces, representatives, leads (forms inbox), articles, media |
| `src/globals` | Site settings, theme (colors/fonts), navigation, and the text of every page |
| `src/seed` | Persian starter content + the 31 provinces |
| `src/lib` | CMS data layer, form schemas, email notifications, formatting |
| `src/data` | Province map shapes (MIT, from `iran-map-simple`) and the traced logo mark |

Nothing visible on the site is hard-coded: texts, contact details, menus, colors, fonts, map coverage and form messages are all editable in the admin panel.

## Pages

Home, About, Products (filters are plain links: `/products?category=bulk&type=plant`), Product detail, Brands, Brand detail, Network (map, steps, FAQ), Partnership, Representation (`/representation?province=isfahan` preselects a province), Contact and Articles. **Articles stay hidden** (menu, sitemap and the pages themselves) until the first one is published; the setting `Site settings → Articles` can force show or hide.

Forms (representation: name, mobile, province; partnership; contact) are saved in the admin under **Leads** and emailed to the address set in Site settings. Payment terms are never shown on the public site.

## Deploying on the ArvanCloud VPS

```bash
cp .env.example .env     # set DB_PASSWORD, PAYLOAD_SECRET (openssl rand -hex 32), NEXT_PUBLIC_SITE_URL, SMTP_*
docker compose up -d --build                    # database, migrations, then the site on 127.0.0.1:3000
docker compose run --rm tools pnpm seed         # first time only: starter content on the empty database
```

Put nginx in front (`deploy/nginx.conf.sample`) and add a certificate with certbot. Uploaded pictures and fonts live in the `media` volume; back up that volume and the `db-data` volume.

### Docker Hub (built by GitHub)

`.github/workflows/docker.yml` builds two images, `<user>/nikoufood` (the site) and `<user>/nikoufood-tools` (migrations and seed), and pushes them to Docker Hub on every push to `main`, every `v*` tag and the manual **Run workflow** button. Pull requests only build. Add two repository secrets first: `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN`. **Keep the Docker Hub repositories private**: the images contain the paid fonts. On the server use `docker-compose.prod.yml` (it only pulls images; see the comments at its top).

**After a change to CMS fields** (developers): `pnpm payload generate:types`, then `pnpm migrate:create <name>` and commit `src/migrations`. The `migrate` service applies it on the next `docker compose up -d --build`.

## One-command server install (`install.sh`)

`deploy/install.sh` sets the site up on a Debian or Ubuntu server, It asks questions in plain English and does the rest.

You only need `install.sh` on the server. It downloads the newest server kit (and, for a native install, the newest site files) from the GitHub release by itself:

1. In GitHub, open Actions, run the **Release files** workflow once (or push a tag such as `v1.0.0`). It publishes a release.
2. Copy `deploy/install.sh` to the server and run `sudo bash install.sh`. The repository is private, so it asks for a GitHub token with read access to Contents (create one at GitHub, Settings, Developer settings, Fine-grained tokens). It is kept in `/etc/nikou/github-token` for later upgrades. For no questions about it: `sudo GITHUB_TOKEN=<token> bash install.sh`.
3. If you would rather copy files by hand, put `nikoufood-<version>-linux-x64.tar.gz` next to `install.sh` and it is used instead of downloading.

The installer asks:

- **Docker or native.** Docker pulls the images from Docker Hub. Native unpacks the release tarball and runs it with systemd (no Docker needed).
- **Do you already have PostgreSQL?** Yes: connect with host, user and password, or let the installer make a separate database and user inside the PostgreSQL already on the server and connect to it by itself. The second choice is offered when PostgreSQL is running on the server and the installer can use the `postgres` superuser. No: the installer installs one for you (a container for Docker, the Debian package for native).
- Website address, port (default 3000), first admin, starter content, mail, ArvanCloud CDN, and optional backups.
- **Arvan API key (optional, asked when the site is behind Arvan).** With it the installer adds the A record of the address in Arvan by itself, first with the cloud switched off. Arvan's cloud would answer Let's Encrypt's check instead of your server and the certificate would never be issued (error 502). Once Caddy has its certificate the installer switches the cloud on, and asks Arvan for managed HTTPS. The domain must already be in your Arvan account. Without a key it tells you what record to add by hand. `sudo nikou arvan-dns` does just this step later (also the fix if you see a 502 right after installing). The key is kept in `/etc/nikou/arvan-key`, readable by root only, and is never given to the site.

It never touches another app's PostgreSQL settings or Caddy file. The site gets its own `/etc/caddy/sites/nikoufood.caddy`.

Afterwards use `nikou` (or just `nikou` for a menu): `status`, `upgrade`, `rollback`, `backup`, `restore`, `logs`, `doctor`, `secrets`. Example: `nikou upgrade` downloads the newest version and rolls back by itself if it does not start.

### Updating the site

Every release has a version number, and a server only moves to a higher one. To publish a new version:

```
git tag v1.2.0
git push origin v1.2.0
```

The **Release files** workflow then builds the files, checks that the new tarball really starts and answers, and publishes a GitHub release. (The **Run workflow** button does the same with the `version` in `package.json`.) For Docker servers the **Docker** workflow builds the images on the same tag.

On the server there are two ways to apply it, and both give the same two choices, **now** or **tonight**:

- **Downloads are fast and resumable:** a release is fetched in 8 parallel pieces, each retried, so a poor connection does not start over. Every release has two files: the full one (site, Node and tools) and a small `.app.tar.gz` with only the site code. If Node and the libraries did not change, `nikou update` downloads just the small file (about 10 MB instead of 370 MB) and builds the full release on the server.
- **The command updates itself:** `nikou update` first replaces `nikou` with the copy in the newest release (`sudo nikou self-update` does just that), so new installer fixes reach a server without running `install.sh` again.
- **By hand:** `sudo nikou update` downloads the newest version (Docker: pulls the newest images), then asks `Upgrade now?`. Answer no and it is applied tonight at `UPGRADE_AT` (default 03:30 Tehran time, set in `/etc/nikou/nikou.conf`). Use `--now` or `--tonight` to skip the question. A waiting version can be applied at once with `sudo nikou upgrade-scheduled`.
- **By itself:** `sudo nikou github-deploy` (the installer offers it at the end) makes a key-only user called `nikoudeploy` and a key, then shows four secrets one at a time to paste into GitHub (environment `production`: `DEPLOY_SSH_KEY`, `DEPLOY_USER`, `DEPLOY_HOST`, `DEPLOY_KNOWN_HOSTS`; for a Docker server also `DEPLOY_MODE` = `docker`). After that, each new `v...` tag is sent to the server by the **deploy** job and applied tonight. Run it again to replace the key.

If the server cannot reach GitHub, `install.sh` and `nikou update` say which files to upload by hand with `scp`, wait for them, and go on by themselves.

Before an upgrade the installer checks that the file is for this machine type (x64 or arm64) and that there is enough free disk space, and changes nothing if not. A failed upgrade goes back to the previous version by itself.

### Safety nets

- **Dry run:** `sudo nikou install --dry-run` asks the questions and lists everything the install would do. Nothing is written or changed.
- **Restore test:** every Sunday the newest backup is restored into a scratch database, compared with the live one and thrown away (`sudo nikou restore-test` does it now). The live database is never touched. The backup holds both the database and the uploaded pictures.
- **Alerts by email:** if the mail settings are set, a failed backup, upgrade or restore test, and a site that does not answer twice in a row (checked every 10 minutes), are emailed to the alert address (asked with the mail questions; default is the admin email). `sudo nikou doctor` shows whether all of this is switched on.

## Speed

- **Pictures** go through the site's image optimizer: AVIF or WebP, sized for each screen, made on the first visit and kept on disk for 31 days. Nothing to convert by hand.
- **Text and code** are compressed by Caddy (zstd or gzip). The 3D scenes load after the page text.
- **Cache headers:** site files (`/_next/static`) are kept by browsers for a year (set by Next). `/brand/*` and uploaded media (`/api/media/file/*`) are kept for 30 days.
- **Arvan edge cache (done in the Arvan panel, CDN section, caching rules):** cache these paths so visitors get them from a nearby Arvan server instead of the VPS: `/_next/static/*`, `/_next/image*`, `/api/media/file/*`, `/brand/*`. Do not cache `/admin`, `/api` (other than media files) or form posts. After changing an uploaded file in the admin, purge the Arvan cache for that path if the old picture still shows.

## Local notes

- `pnpm dev` uses Payload's automatic schema push; production uses migrations only.
- After `pnpm seed` (or `SEED_FORCE=1 pnpm seed`, which overwrites content) delete `.next/dev/cache/fetch-cache` and restart the dev server: seeding outside Next does not clear the page cache.
- `pnpm lint` and `npx tsc --noEmit` must stay clean; `pnpm build` needs no database.
- `tools/render` (Playwright) renders the butter stand-in pictures; `node tools/make-icons.cjs` rebuilds the fallback icons and share image from the logo. Neither is part of the site build.
- The fonts need licence codes from FontIran; until then they stay in this private repository.

## SEO workspace

In Payload, open **سئو → سئوی صفحات**. Create an entry with its exact public path. The page keeps its generated metadata for blank fields. Use one primary target per keyword cluster, and add related pages, FAQ entries and review details as needed. For articles, edit the visible FAQ under the “پرسش‌های متداول” heading in the article body. Publication audits run a few minutes after a publish or SEO edit, with an immediate check available in the list view.

Enable analytics in Site Settings to collect aggregate contact clicks and mobile web vitals, subject to the existing consent setting. Successful forms and missing-page requests are counted separately. The panel reports the last 30 days. It stores counts and timing values without visitor IDs. These are engagement measures rather than confirmed phone calls or WhatsApp messages.

To connect Search Console, set `GSC_PROPERTY` (for example `sc-domain:nikoufood.ir`), `GSC_CLIENT_ID`, `GSC_CLIENT_SECRET`, and `GSC_REFRESH_TOKEN` on the server. Use the `webmasters.readonly` OAuth scope and an account with access to the property. The dashboard stays usable without Search Console.

### IndexNow

The production site ships a persistent, public IndexNow verification key. The root verification file is served by Next.js at `https://nikoufood.ir/a31aaed8f9ab0d5dd68979e20618d00d322cd76ff3d9f41a26a898353b76649e.txt`. The file contains the key used by the server-side submission task.

Deploy using the normal release process (including the new Payload jobs migration). Check that the public HTTPS key URL returns 200 and the exact key as plain text:

```bash
curl -fsS https://nikoufood.ir/a31aaed8f9ab0d5dd68979e20618d00d322cd76ff3d9f41a26a898353b76649e.txt
```

Then set `INDEXNOW_ENABLED=true` in the production server environment (`/etc/nikou/env` for the installer, or the Compose environment file for a manual Docker install) and restart the application. The runtime site URL must be exactly `https://nikoufood.ir` (with an optional trailing slash). Keep the flag false in development, CI and staging.

Products, brands, articles (including scheduled publishes), CMS page copy, article visibility, page SEO settings and redirects trigger notifications when a public canonical page changes or is removed. Draft-only edits, identical saves and non-indexable pages are excluded. A renamed published document submits both its old and new public paths. The article listing is also notified when its public cards or visibility change. Notifications are queued in Payload and submitted in batches by its existing jobs runner, usually within two minutes of the change. There are three attempts at most for a transient HTTP/network failure; remote failures do not block content publication.

Look for **IndexNow accepted URL changes** in application logs after the next legitimate publication. A 200 or 202 response indicates reception, and 202 means ownership validation is pending. If a submission fails, inspect the failed `indexNowSubmit` job in the Payload jobs collection and the **IndexNow submission failed** log. Verify the root key URL, host and environment first. To recover, an administrator can resubmit only the affected URLs by POSTing the failed job's paths (converted to absolute apex URLs) in an IndexNow JSON request using the documented key, host and `urlList`, or requeue its original input using Payload's Local API. Avoid creating fake publication changes to trigger recovery. See [IndexNow documentation](https://www.indexnow.org/documentation) for status codes and payload format. No bulk initial submission is made.

Run the focused tests locally with `pnpm exec tsx --test tests/indexnow.test.ts`. The optional database integration check uses a fresh migrated PostgreSQL database named `nikou_indexnow` on 127.0.0.1. Set `INDEXNOW_TEST_DATABASE_URL` to that disposable database and run `pnpm exec tsx tests/indexnow.integration.ts`. It runs the actual Payload scheduling and submission tasks with a mocked IndexNow endpoint.

### GA4 conversion measurement

In Site Settings, keep analytics enabled with the existing direct Google Analytics measurement ID (`G-T0ZVYKE9LV`), and leave the GTM field empty. Visitor analytics requires an affirmative consent choice; declining or withdrawing consent disables the direct GA4 tag and first-party browser telemetry. Existing stored consent choices continue to work. The CMS's anonymous aggregate count of successfully saved leads remains independent of GA4 consent.

GA4 receives these explicit events:

| Event | Meaning | Additional event parameter |
| --- | --- | --- |
| `generate_lead` | A newly created CMS lead | `enquiry_type`: `quotation` for partnership, `representation` for an agency application, or `general` for a contact enquiry |
| `phone_click` | A deliberate telephone-link click | None |
| `whatsapp_click` | A deliberate WhatsApp-link click | None |

A validation error, honeypot response, rate-limited request or duplicate acknowledgement carries no conversion metadata. The successful lead action dispatches its conversion once, only when consent exists at submission and is still granted when the result arrives. No lead ID, phone number, message, names, email, or clicked destination is sent with these events. Explicit page-location and referrer parameters omit query strings and fragments; this also omits query-based campaign attribution from those URLs. Advertising signals stay disabled.

After deployment, open the existing GA4 property:

1. Go to **Admin → Data display → Events**. Mark `generate_lead` as a key event, or create a key event with that exact name before the first submission arrives. Keep `phone_click` and `whatsapp_click` as ordinary events.
2. In **Admin → Data display → Custom definitions**, create an event-scoped custom dimension named Enquiry type with event parameter `enquiry_type`.
3. Review the web data stream's **Enhanced measurement** settings. Disable automatic **Form interactions**, **Outbound clicks** and **Site search** for this site so Google's automatic events cannot capture enquiry form URLs, contact-link destinations or search/query values. Preserve the existing data-redaction settings. Review automatic history-based page views and the configured query-parameter redaction for any sensitive URL parameters. These stream-level settings are administered in GA4.
4. With Google Tag Assistant or the browser's Network panel, verify that analytics is absent before consent and after denial. After consent, verify a real new lead produces one `generate_lead` with the correct enquiry category, and a deliberate contact-link click produces only its intent event. Check **Realtime** or **DebugView** and the CMS lead inbox. Do not send dummy enquiries on production just to generate conversions.

Google's documentation covers [marking events as key events](https://support.google.com/analytics/answer/13128484), [custom dimensions](https://support.google.com/analytics/answer/14240153), and [data redaction](https://support.google.com/analytics/answer/13544947).

Run `pnpm exec tsx --test tests/ga4.test.ts` for consent, routing and payload tests. The disposable PostgreSQL integration check uses a fresh migrated local database named `nikou_ga4` on 127.0.0.1; set `GA4_TEST_DATABASE_URL` to that database and run `pnpm exec tsx tests/ga4.integration.ts`. It verifies real lead creation, concurrency, first-party counters, and failure handling without sending real GA4 events or email.
