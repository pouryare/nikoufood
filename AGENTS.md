# For AI agents — READ FIRST

## Editing this site's content: use the API, NOT seed files

This project has a **Payload CMS API key feature** (enabled on the `users` collection,
`auth.useAPIKey: true`). It is the intended way to read and change site content
(brands, products, articles, pages, navigation, theme, settings, etc.) programmatically.

**Do NOT create or run seed files / scripts to change content.** Ask the user to provide
an **API key** (Users → their admin account → "Enable API Key" in `/admin`), then use the
REST or GraphQL API to make changes.

### How to use it
- REST base: `https://<site>/api/<collection>` (e.g. `/api/brands`, `/api/products`,
  `/api/navigation`, `/api/globals/site-settings`).
- Auth header: `Authorization: users API-Key <KEY>`.
- API-key access is **admin-only** (editors must log in normally), enforced in
  [`src/access/index.ts`](src/access/index.ts) (`isStaff`).

Example:
```sh
curl -X PATCH https://<site>/api/brands/3 \
  -H "Authorization: users API-Key <KEY>" \
  -H "Content-Type: application/json" \
  -d '{"name":"...","featured":true}'
```

If the user has not provided a key, **ask for one** — do not fall back to seed scripts.