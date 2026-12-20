export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startArticleScheduler } = await import('./instrumentation.node')
    startArticleScheduler()
  }
}
