export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.NODE_ENV !== 'production') return
  if (process.env.NEXT_PHASE === 'phase-production-build') return

  const [{ getPayload }, { default: config }] = await Promise.all([
    import('payload'),
    import('./payload.config'),
  ])

  async function startArticleScheduler() {
    try {
      await getPayload({ config })
      await getPayload({ config, cron: true })
    } catch (error) {
      console.error('Could not start the Payload jobs runner. Retrying in 60 seconds.', error)
      setTimeout(startArticleScheduler, 60_000).unref()
    }
  }

  void startArticleScheduler()
}
