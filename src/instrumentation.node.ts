import { getPayload } from 'payload'
import config from './payload.config'

export function startArticleScheduler() {
  if (process.env.NODE_ENV !== 'production' || process.env.NEXT_PHASE === 'phase-production-build') return

  async function start() {
    try {
      await getPayload({ config })
      await getPayload({ config, cron: true })
    } catch (error) {
      console.error('Could not start the Payload jobs runner. Retrying in 60 seconds.', error)
      setTimeout(start, 60_000).unref()
    }
  }

  void start()
}
