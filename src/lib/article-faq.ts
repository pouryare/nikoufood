import type { Article } from '@/payload-types'

function nodeText(node: unknown): string {
  if (!node || typeof node !== 'object') return ''
  if ('type' in node && node.type === 'linebreak') return '\n'
  if ('text' in node && typeof node.text === 'string') return node.text
  return 'children' in node && Array.isArray(node.children) ? node.children.map(nodeText).join('') : ''
}

export function articleFaq(content: Article['content']): { question: string; answer: string }[] {
  const items: { question: string; answer: string }[] = []
  let inFaq = false
  let question = ''
  const nodes = content?.root?.children
  if (!Array.isArray(nodes)) return items

  for (const node of nodes) {
    if (!node || typeof node !== 'object') {
      question = ''
      continue
    }
    if (node.type === 'heading' && node.tag === 'h2') {
      const heading = nodeText(node).normalize('NFKC').replace(/ي/g, 'ی').replace(/[\s\u200c\u200d:：]/g, '')
      inFaq = heading === 'پرسشهایمتداول'
      question = ''
    } else if (inFaq && node.type === 'heading' && node.tag === 'h3') {
      question = nodeText(node).trim()
    } else if (inFaq && question && node.type === 'paragraph') {
      const answer = nodeText(node).trim()
      if (answer) {
        items.push({ question, answer })
        question = ''
      }
    } else {
      question = ''
    }
  }

  return items
}
