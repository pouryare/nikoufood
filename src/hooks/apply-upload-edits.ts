import type { CollectionBeforeOperationHook, GlobalBeforeOperationHook } from 'payload'

/**
 * When an editor crops / focal-points an image from inside another document
 * (e.g. a board-member photo on the about-page global), the admin sends
 * `?uploadEdits=...` to THAT document's endpoint. Payload only honours
 * uploadEdits on the media collection itself, so a global/collection save
 * silently drops them and the media doc keeps its original values.
 *
 * Forward the edits to the referenced media doc(s) before the save proceeds.
 * The media update then re-reads the stored file, applies the crop (sharp)
 * and persists focalX/focalY + regenerated sizes.
 */

type UploadEdits = {
  crop?: { x: number; y: number; width?: number; height?: number }
  focalPoint?: { x: number; y: number }
  widthInPixels?: number
  heightInPixels?: number
}

const num = (v: unknown): number | undefined => {
  const n = Number(v)
  return v !== undefined && v !== null && v !== '' && Number.isFinite(n) ? n : undefined
}

function parseUploadEdits(raw: unknown): UploadEdits | null {
  if (!raw || typeof raw !== 'object') return null
  const e = raw as Record<string, unknown>
  const fp = e.focalPoint as Record<string, unknown> | undefined
  const crop = e.crop as Record<string, unknown> | undefined
  const edits: UploadEdits = {}
  if (fp) {
    const x = num(fp.x)
    const y = num(fp.y)
    if (x !== undefined && y !== undefined) edits.focalPoint = { x: Math.round(x), y: Math.round(y) }
  }
  if (crop) {
    const x = num(crop.x)
    const y = num(crop.y)
    const wPct = num(crop.width)
    const hPct = num(crop.height)
    if (x !== undefined && y !== undefined) edits.crop = { x, y, ...(wPct !== undefined ? { width: wPct } : {}), ...(hPct !== undefined ? { height: hPct } : {}) }
  }
  const w = num(e.widthInPixels)
  const h = num(e.heightInPixels)
  if (w) edits.widthInPixels = Math.round(w)
  if (h) edits.heightInPixels = Math.round(h)
  return edits.focalPoint || edits.crop ? edits : null
}

/** Media ids in normalized upload values: `{ relationTo: 'media', value }`. */
function collectMediaIds(data: unknown, out = new Set<string | number>()): Set<string | number> {
  if (Array.isArray(data)) {
    for (const item of data) collectMediaIds(item, out)
    return out
  }
  if (!data || typeof data !== 'object') return out
  const obj = data as Record<string, unknown>
  if (obj.relationTo === 'media' && obj.value !== undefined && obj.value !== null && obj.value !== '') out.add(obj.value as string | number)
  for (const v of Object.values(obj)) collectMediaIds(v, out)
  return out
}

/** Depth-0 upload values inside blocks/arrays are bare ids (e.g. `photo: 2`). */
function collectBareIds(data: unknown, out = new Set<string | number>()): Set<string | number> {
  if (Array.isArray(data)) {
    for (const item of data) collectBareIds(item, out)
    return out
  }
  if (!data || typeof data !== 'object') return out
  for (const v of Object.values(data as Record<string, unknown>)) {
    if (typeof v === 'number' || (typeof v === 'string' && /^-?\d+$/.test(v))) out.add(v as string | number)
    else if (v && typeof v === 'object') collectBareIds(v, out)
  }
  return out
}

export async function applyUploadEdits(req: { payload?: unknown; query?: Record<string, unknown> }, data: unknown) {
  const payload = (req as { payload?: { logger?: { error: (...a: unknown[]) => void; info: (...a: unknown[]) => void }; update?: (a: never) => Promise<unknown>; findByID?: (a: never) => Promise<unknown> } }).payload
  if (!payload?.update) return
  const query = (req.query ?? {}) as Record<string, unknown>
  const edits = parseUploadEdits(query.uploadEdits)
  if (!edits) return
  const ids = new Set<string | number>([...collectMediaIds(data), ...collectBareIds(data)])
  // Keep only ids that are actual media docs (bare-id sweep also catches unrelated numbers).
  const mediaIds: (string | number)[] = []
  for (const id of ids) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const doc = await (payload.findByID as any)?.({ collection: 'media', id, depth: 0, req, overrideAccess: true })
      if (doc) mediaIds.push(id)
    } catch {
      /* not a media id */
    }
  }
  for (const id of mediaIds) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const doc = await (payload.findByID as any)?.({ collection: 'media', id, depth: 0, req, overrideAccess: true })
      const dw = num((doc as { width?: unknown })?.width)
      const dh = num((doc as { height?: unknown })?.height)
      const target: UploadEdits = {}
      if (edits.focalPoint) target.focalPoint = edits.focalPoint
      // Only the photo the editor actually cropped carries pixel dims matching its own size.
      // Applying those pixels to any other photo makes sharp fail: "extract_area: bad extract area".
      const isCropTarget = edits.crop && dw !== undefined && dh !== undefined && edits.widthInPixels !== undefined && edits.heightInPixels !== undefined && edits.widthInPixels === dw && edits.heightInPixels === dh
      if (isCropTarget && edits.crop) {
        // Recompute pixels from the percent crop so the extract area is always inside this image.
        const wPct = edits.crop.width ?? 100
        const hPct = edits.crop.height ?? 100
        const pw = Math.min(dw, Math.max(1, Math.round((wPct / 100) * dw)))
        const ph = Math.min(dh, Math.max(1, Math.round((hPct / 100) * dh)))
        const left = Math.min(dw - pw, Math.max(0, Math.floor((edits.crop.x / 100) * dw)))
        const top = Math.min(dh - ph, Math.max(0, Math.floor((edits.crop.y / 100) * dh)))
        target.crop = { x: dw ? (left / dw) * 100 : 0, y: dh ? (top / dh) * 100 : 0 }
        target.widthInPixels = pw
        target.heightInPixels = ph
      }
      if (!target.focalPoint && !target.crop) continue
      // Fresh request (no shared transaction/id) so a failure here can never abort the parent save.
      const freshReq: Record<string, unknown> = { ...(req as Record<string, unknown>), transactionID: undefined, query: { ...query, uploadEdits: target } }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (payload.update as any)({ collection: 'media', id, data: {}, req: freshReq })
    } catch (err) {
      payload.logger?.error(err, 'applyUploadEdits: forwarding uploadEdits to media failed')
    }
  }
}

export const applyUploadEditsGlobal: GlobalBeforeOperationHook = async ({ args }) => {
  await applyUploadEdits(args.req as never, (args as { data?: unknown }).data)
  return args
}

export const applyUploadEditsCollection: CollectionBeforeOperationHook = async ({ args, collection }) => {
  // Media's own saves already honour uploadEdits — only forward from other collections.
  if (collection?.slug !== 'media') await applyUploadEdits(args.req as never, (args as { data?: unknown }).data)
  return args
}
