import { seedCatalog } from '../data/catalog'
import { bookStatuses, courseTypes, resourceKinds, stages, terms } from '../types'
import type { Book, CatalogData, Chapter, Edition, Section } from '../types'
export { knowledgePool } from '../data/knowledge'
export { setNodeKnowledge } from './nodeOperations'

const storageKey = 'metis-gnosis.catalogue-prototype.v1'
let loadedSnapshot: string | null | undefined

export function bookTitle(book: Book): string {
  return book.stage === '高中'
    ? book.volume
    : book.sourceTitle ?? `${book.grade ?? ''}${book.term ?? ''}`
}

export function editionTitle(edition: Edition): string {
  return `${edition.name}(${edition.year})`
}

export function createId(): string {
  return crypto.randomUUID()
}

function hasText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function hasDuplicateIds(values: { id: string }[]): boolean {
  return new Set(values.map(value => value.id)).size !== values.length
}

function isSection(value: unknown): value is Section {
  if (!isRecord(value) || !hasText(value.id) || !hasText(value.title)) return false
  if (value.hours !== undefined && (typeof value.hours !== 'number' || !Number.isFinite(value.hours) || value.hours < 0)) return false
  if (value.type !== undefined && value.type !== '正式章节' && value.type !== '补充章节') return false
  if (value.status !== undefined && value.status !== '上线' && value.status !== '草稿') return false
  if (value.entryOrder !== undefined && (typeof value.entryOrder !== 'number' || !Number.isInteger(value.entryOrder) || value.entryOrder < 1)) return false
  if (value.links === undefined) return true
  const links = value.links
  if (!isRecord(links)) return false
  return resourceKinds.every(kind => {
    const items = links[kind]
    return items === undefined || (Array.isArray(items) && items.every(item => isRecord(item)
      && hasText(item.id) && hasText(item.name) && (item.status === undefined || item.status === '上线' || item.status === '草稿')))
  })
}

function isChapter(value: unknown): value is Chapter {
  return isRecord(value) && isSection(value)
    && Array.isArray(value.sections) && value.sections.every(isSection)
}

export function validateBook(book: Book, data: CatalogData): string | null {
  const edition = data.editions.find(item => item.id === book.editionId)
  if (!edition || edition.stage !== book.stage || edition.subject !== book.subject) {
    return '请选择与当前学段、学科一致的教材版本。'
  }
  if (book.stage === '高中') {
    if (!book.courseType || !courseTypes.includes(book.courseType)) return '请选择教材类型。'
    if (!hasText(book.volume)) return '请填写册数，如必修第一册、选择性必修第二册或选修1-1。'
    if (book.courseType === '必修' ? !book.volume.startsWith('必修') : !/^(选择性必修|选修)/.test(book.volume)) return '册数须填写完整名称，并与教材类型一致。'
    if (book.grade || book.term) return '高中分册请按教材类型与册名保存。'
  } else if (!hasText(book.grade) || !book.term || !terms.includes(book.term)) {
    return '请选择年级和上下册。'
  }
  const sameVolume = (other: Book) => book.stage === '高中'
    ? other.courseType === book.courseType && other.volume.trim() === book.volume.trim()
    : other.grade === book.grade && other.term === book.term
  if (data.books.some(other => other.id !== book.id && other.editionId === book.editionId && sameVolume(other))) {
    return '该版本下已有同名分册，请更换名称。'
  }
  return null
}

function isCatalog(value: unknown): value is CatalogData {
  if (!isRecord(value) || !Array.isArray(value.editions) || !Array.isArray(value.books)) return false
  const editions: Edition[] = value.editions
  const books: Book[] = value.books
  if (!editions.every(edition => edition && hasText(edition.id) && hasText(edition.name)
    && hasText(edition.subject) && stages.includes(edition.stage) && Number.isInteger(edition.year))) {
    return false
  }
  if (!books.every(book => book && hasText(book.id) && stages.includes(book.stage)
    && typeof book.volume === 'string' && bookStatuses.includes(book.status)
    && (book.sourceTitle === undefined || hasText(book.sourceTitle))
    && hasText(book.updatedAt) && !isNaN(Date.parse(book.updatedAt))
    && Array.isArray(book.chapters) && book.chapters.every(isChapter)
    && !hasDuplicateIds([...book.chapters, ...book.chapters.flatMap(chapter => chapter.sections)]))) {
    return false
  }
  return !hasDuplicateIds(editions) && !hasDuplicateIds(books)
    && books.every(book => validateBook(book, { editions, books }) === null)
}

export function loadCatalog(): CatalogData {
  const snapshot = localStorage.getItem(storageKey)
  if (snapshot === null) {
    loadedSnapshot = null
    return structuredClone(seedCatalog)
  }
  let saved: unknown
  try {
    saved = JSON.parse(snapshot)
  } catch {
    throw new Error('本地教材目录无法读取，请检查浏览器中的保存数据。')
  }
  if (isRecord(saved) && Array.isArray(saved.books)) {
    for (const book of saved.books) {
      if (!isRecord(book) || book.stage !== '高中') continue
      const oldType = book.courseType
      if (typeof book.volume === 'string' && !/^(必修|选择性必修|选修)/.test(book.volume)) book.volume = String(oldType ?? '') + book.volume
      if (oldType === '选择性必修') book.courseType = '选修'
    }
  }
  if (!isCatalog(saved)) throw new Error('本地教材目录格式有误，请检查保存数据。')
  loadedSnapshot = snapshot
  return saved
}

export function saveCatalog(data: CatalogData): void {
  if (!isCatalog(data)) throw new Error('教材目录信息不完整，请检查分册和章节。')
  const previous = localStorage.getItem(storageKey)
  if (loadedSnapshot !== undefined && previous !== loadedSnapshot) {
    throw new Error('教材目录已在其他页面更新，请刷新后再保存。')
  }
  const snapshot = JSON.stringify(data)
  localStorage.setItem(storageKey, snapshot)
  loadedSnapshot = snapshot
}
