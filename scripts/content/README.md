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
