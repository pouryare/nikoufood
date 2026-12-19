import { notFound, permanentRedirect } from 'next/navigation'
import { articlesEnabled } from '@/lib/cms'

export default async function BlogAlias() {
  if (!(await articlesEnabled())) notFound()
  permanentRedirect('/articles')
}
