import { HomePage, homeMetadata } from '@/components/home/HomePage'

export async function generateMetadata() {
  return { ...(await homeMetadata()), robots: { index: false, follow: true } }
}

export default function HybridPage() {
  return <HomePage hybrid />
}
