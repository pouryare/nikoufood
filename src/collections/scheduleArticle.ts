import type { PayloadHandler } from 'payload'
import { isStaff } from '../access'
import type { PayloadJob } from '../payload-types'

export const scheduleArticle: PayloadHandler = async (req) => {
  const { payload, user } = req
  if (!user || !(await isStaff({ req }))) {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  const id = Number(req.routeParams?.id)
  if (!Number.isSafeInteger(id) || id < 1) {
    return Response.json({ error: 'Invalid article ID' }, { status: 400 })
  }

  const article = await payload.findByID({
    collection: 'articles',
    id,
    draft: true,
    depth: 0,
    disableErrors: true,
    overrideAccess: false,
    req,
  })
  if (!article) return Response.json({ error: 'Article not found' }, { status: 404 })

  const date = article.publishedAt
  if (article._status !== 'draft' || !date || !(Date.parse(date) > Date.now())) {
    return Response.json({ error: 'Set a future publication date on the draft first' }, { status: 409 })
  }

  const { docs: [pending] } = await payload.db.find<PayloadJob>({
    collection: 'payload-jobs',
    limit: 1,
    where: {
      taskSlug: { equals: 'schedulePublish' },
      'input.doc.relationTo': { equals: 'articles' },
      'input.doc.value': { equals: String(id) },
      'input.type': { equals: 'publish' },
      completedAt: { exists: false },
      hasError: { not_equals: true },
    },
  })
  if (pending) {
    if (Date.parse(pending.waitUntil ?? '') !== Date.parse(date)) {
      return Response.json({ error: 'Remove the previous schedule in the admin panel first' }, { status: 409 })
    }
    return Response.json({ id: pending.id, scheduledFor: pending.waitUntil })
  }

  const job = await payload.jobs.queue({
    task: 'schedulePublish',
    waitUntil: new Date(date),
    input: {
      type: 'publish',
      // Payload's Schedule drawer stores and queries document IDs as JSON strings.
      doc: { relationTo: 'articles', value: String(id) as unknown as number },
      user: { relationTo: user.collection, value: user.id },
    },
    req,
  })
  return Response.json({ id: job.id, scheduledFor: job.waitUntil }, { status: 201 })
}
