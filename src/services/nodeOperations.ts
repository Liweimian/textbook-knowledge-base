import { resourceKinds, type CatalogData, type NodeFields, type NodeLinks, type ResourceItem, type Section } from '../types'

export interface NodeSelection {
  bookId: string
  chapterId: string
  sectionId?: string
}

export function setNodeKnowledge(data: CatalogData, bookId: string, chapterId: string, sectionId: string | undefined, points: ResourceItem[]): CatalogData {
  const book = data.books.find(item => item.id === bookId)
  const chapter = book?.chapters.find(item => item.id === chapterId)
  const node = sectionId ? chapter?.sections.find(item => item.id === sectionId) : chapter
  if (!node || !chapter || !book) throw new Error('原章节已不存在，请重新选择。')
  const links = { ...node.links, 知识点: Array.from(new Map(points.map(point => [point.id, point])).values()) }
  const updated = sectionId
    ? { ...chapter, sections: chapter.sections.map(section => section.id === sectionId ? { ...section, links } : section) }
    : { ...chapter, links }
  const chapters = book.chapters.map(item => item.id === chapterId ? updated : item)
  const updatedAt = new Date().toLocaleDateString('sv-SE')
  return { ...data, books: data.books.map(item => item.id === bookId ? { ...item, chapters, updatedAt } : item) }
}

function combinedLinks(target: NodeLinks = {}, source: NodeLinks = {}): NodeLinks {
  const links: NodeLinks = {}
  for (const kind of resourceKinds) {
    const unique = new Map<string, ResourceItem>()
    for (const item of [...(target[kind] ?? []), ...(source[kind] ?? [])]) {
      if (!unique.has(item.id)) unique.set(item.id, item)
    }
    if (unique.size) links[kind] = Array.from(unique.values())
  }
  return links
}

function nextEntry(siblings: NodeFields[]) {
  return siblings.reduce((n, item) => Math.max(n, item.entryOrder ?? 0), siblings.length) + 1
}

function appendCopy<T extends Section>(source: T, siblings: T[]): T {
  let title = source.title
  const taken = new Set(siblings.map(node => node.title))
  let number = 1
  while (taken.has(title)) {
    title = source.title + (number === 1 ? '（副本）' : `（副本${number}）`)
    number++
  }
  const node: T = { ...structuredClone(source), id: crypto.randomUUID(), title, entryOrder: nextEntry(siblings) }
  siblings.push(node)
  return node
}

export type TransferMode = 'copy' | 'merge'
export type NodeDestination = { bookId: string; chapterId?: string; sectionId?: string }

export function transferNode(data: CatalogData, source: NodeSelection, dest: NodeDestination, mode: TransferMode) {
  const next = structuredClone(data)
  const from = next.books.find(item => item.id === source.bookId)
  const to = next.books.find(item => item.id === dest.bookId)
  const chapter = from?.chapters.find(item => item.id === source.chapterId)
  const section = chapter?.sections.find(item => item.id === source.sectionId)
  const targetChapter = to?.chapters.find(item => item.id === dest.chapterId)
  const targetSection = targetChapter?.sections.find(item => item.id === dest.sectionId)
  if (!from || !to || !chapter || (source.sectionId && !section) || from.stage !== to.stage || from.subject !== to.subject) {
    throw new Error('请选择相同学段和学科的有效目标。')
  }
  const stamp = new Date().toLocaleDateString('sv-SE')
  to.updatedAt = stamp
  if (mode === 'copy') {
    if (section) {
      if (!targetChapter) throw new Error('请选择要复制到的章。')
      const copied = appendCopy(section, targetChapter.sections)
      return { data: next, selection: { bookId: to.id, chapterId: targetChapter.id, sectionId: copied.id } }
    }
    const copied = appendCopy(chapter, to.chapters)
    copied.sections.forEach(item => { item.id = crypto.randomUUID() })
    return { data: next, selection: { bookId: to.id, chapterId: copied.id } }
  }
  const target = section ? targetSection : targetChapter
  const original = section ?? chapter
  if (!target || !targetChapter || target === original) throw new Error('请选择同层级的其他章节。')
  target.links = combinedLinks(target.links, original.links)
  if (original.hours !== undefined) target.hours = (target.hours ?? 0) + original.hours
  if (section) {
    chapter.sections = chapter.sections.filter(item => item !== section)
  } else {
    from.chapters = from.chapters.filter(item => item !== chapter)
    const occupied = new Set(to.chapters.flatMap(item => [item.id, ...item.sections.map(s => s.id)]))
    for (const child of chapter.sections) {
      if (occupied.has(child.id)) child.id = crypto.randomUUID()
      occupied.add(child.id)
      child.entryOrder = nextEntry(targetChapter.sections)
      targetChapter.sections.push(child)
    }
  }
  from.updatedAt = stamp
  return { data: next, selection: { bookId: to.id, chapterId: targetChapter.id, sectionId: section ? target.id : undefined } }
}
