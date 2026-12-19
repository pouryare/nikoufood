# Approved Nikou copy

These values are written through Payload's REST API. The site continues to serve editable CMS content. Apply the editorial-fields database migration before publishing the copy.

Run a read-only preflight against the intended CMS. Set `NIKOU_CMS_API_KEY` through your usual secret handling, then run:

```sh
node scripts/content/apply-approved-copy.mjs https://<cms-host> preflight-backup.json
```

Review the target and use a fresh backup filename when applying:

```sh
node scripts/content/apply-approved-copy.mjs https://<cms-host> publication-backup.json --apply
```

Keep the backups private. They contain the values needed to restore the modified groups through the same REST endpoints. A global uses POST and a collection record uses PATCH. The script preserves untouched fields within each modified group, including film assets and chapter timing. Pause concurrent copy edits when applying. If an API write fails, the script reports the failed endpoint and keeps the backup. Earlier writes may already have been saved.

The seven landing cards use their approved share text independently of search-engine metadata. Article availability continues to follow the existing CMS visibility setting.

## Search Console copy

The search-ready copy uses a separate manifest. It contains titles and descriptions for the home, about, network, contact and brand pages, plus full Persian descriptions and confirmed specifications for all six products. It preserves the existing short product descriptions, images and variants.

After deploying the SEO changes, preflight the copy against the production CMS and review the backup before publishing:

```sh
node scripts/content/apply-approved-copy.mjs https://nikoufood.ir seo-preflight.json --manifest=scripts/content/search-ready-persian-copy.json
node scripts/content/apply-approved-copy.mjs https://nikoufood.ir seo-publication-backup.json --manifest=scripts/content/search-ready-persian-copy.json --apply
```

Before applying, confirm that nobody has added new product specifications since the review. The manifest replaces the `specs` lists. Only Alanik's single-serve product had a confirmed weight. Obtain the other weights, carton counts, storage and shelf-life details, minimum orders and delivery terms from the product labels or the sales team. Add those facts and upload real product images for bulk Alanik and bulk Khorsand in Payload.

### Connect nikoufood.ir

1. Add the **Domain** property `nikoufood.ir` in Google Search Console. Publish Google's DNS TXT record with the domain's DNS provider, then verify ownership. If using an HTTPS **URL-prefix** property with the HTML-tag method, set `GOOGLE_SITE_VERIFICATION` to the tag's content value in the running app environment and restart. The DNS method needs no app token.
2. After verifying ownership, submit `https://nikoufood.ir/sitemap.xml`. Confirm that the live `https://nikoufood.ir/robots.txt` points to this sitemap.
3. Use URL Inspection on the homepage, `/products/single-serve`, `/products/bulk`, `/wholesale-butter` and the Alanik 10 g product page. Check that Google can fetch the page, sees the submitted canonical URL and finds no noindex tag. Request indexing for these priority pages.
4. Monitor sitemap fetches and the Page indexing report. Combined filters are intentionally excluded. Articles enter the sitemap when the existing CMS visibility rules allow them.

[Google property verification](https://support.google.com/webmasters/answer/9008080) · [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)

### تنظیم اتصال سرویس‌ها از Payload

After deploying the integrations migration, open **تنظیمات ← تنظیمات سایت ← جست‌وجو و آمارگیری** as an administrator. Save IDs only. The site builds the supported tags itself.

| Service | Enter in Payload | Finish in the provider account |
|---|---|---|
| Google Search Console | For the URL-prefix HTML-tag method, enter the `content` value of `google-site-verification`. A CMS value takes precedence over the older environment setting. | Click Verify, then submit `https://nikoufood.ir/sitemap.xml`. For a Domain property, use DNS TXT verification instead. |
| Bing Webmaster Tools | Enter the `content` value of `msvalidate.01` if using HTML-meta verification. | Click Verify and submit the sitemap. The Google Search Console import and DNS methods are also account-side options. |
| Brave Search | No installation ID is required. | Keep public content crawlable and keep the sitemap current. Indexing is determined by Brave. |
| Google Analytics 4 | Enter the web stream's `G-…` measurement ID for a direct install. | Check Realtime or DebugView after accepting analytics. For client-side navigation, keep history-based page changes enabled in the web stream's Enhanced Measurement settings if you rely on automatic page views. |
| Google Tag Manager | Enter the web container's `GTM-…` ID. When present, it replaces direct GA4 loading. | Configure and publish your container. Configure GA4 there if needed. |
| Microsoft Clarity | Enter the project ID from Setup. Leave this blank if Clarity already runs from your GTM container. | Check the live project after a consented visit. Verify masking and avoid sending form contents to analytics. |
| Yandex Webmaster and Pinterest | Enter the respective `content` verification token. | Complete verification in the provider account. |

Enable آمارگیری in Payload when ready. Tracking is blocked by default until the visitor accepts via the analytics control. The preference can be changed from the footer. Verification tags appear in the public HTML regardless of analytics consent. The code does not install a GTM no-JavaScript iframe, so the consent control is never bypassed. Test the configuration using non-production identifiers and do not paste arbitrary JavaScript or account secrets into these fields.

[Brave Search crawler](https://search.brave.com/help/brave-search-crawler)
