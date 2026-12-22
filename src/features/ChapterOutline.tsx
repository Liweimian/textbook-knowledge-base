import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, Ellipsis, FileText, Folder, FolderOpen, ListTree, Plus } from 'lucide-react'
import { MetisDialog } from '@yuanfudao/metis-web-component/dist/MetisDialog'
import { MetisDropdown } from '@yuanfudao/metis-web-component/dist/MetisDropdown'
import { MetisButton } from '@yuanfudao/metis-web-component/dist/MetisButton'
import { chineseOrdinal } from '../services/ordinal'
import type { Book, Chapter, Section } from '../types'
import type { EditorTarget } from './CatalogDialogs'
import './outline.css'

interface OutlineProps {
  book: Book
  onEdit: (target: EditorTarget) => void
  onChange: (next: Book, message: string) => boolean
  focusChapterId?: string
}

interface NodeLocation { chapterId: string; sectionId?: string }
function shiftItem<T>(items: T[], index: number, direction: number) {
  const result = [...items]
  const next = index + direction
  if (index < 0 || next < 0 || next >= result.length) return items
  ;[result[index], result[next]] = [result[next], result[index]]
  return result
}

function NodeActions({ name, index, size, addSection, onEdit, onMove, onDelete }: {
  name: string; index: number; size: number; addSection?: () => void
  onEdit: () => void; onMove: (direction: number) => void; onDelete: () => void
}) {
  const [open, setOpen] = useState(false)
  const items = [
    ...(addSection ? [{ key: 'add', label: '新增节', onClick: addSection }] : []),
    { key: 'edit', label: '编辑名称', onClick: onEdit },
    { key: 'up', label: '上移', disabled: index === 0, onClick: () => onMove(-1) },
    { key: 'down', label: '下移', disabled: index === size - 1, onClick: () => onMove(1) },
    { key: 'delete', label: '删除', danger: true, onClick: onDelete },
  ]
  return (
    <MetisDropdown trigger={['click']} placement="bottomRight" open={open} onOpenChange={setOpen}
      menu={{ items, onClick: () => setOpen(false) }} overlayStyle={{ minWidth: 116 }}>
      <button type="button" className="outline-dots" aria-label={name + '的更多操作'}
        aria-haspopup="menu" aria-expanded={open} title="更多操作">
        <Ellipsis size={17} aria-hidden />
      </button>
    </MetisDropdown>
  )
}

export function ChapterOutline(props: OutlineProps) {
  return <OutlineForBook key={props.book.id} {...props} />
}

function OutlineForBook({ book, onEdit, onChange, focusChapterId }: OutlineProps) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(book.chapters.slice(0, 1).map(item => item.id)))
  const [pending, setPending] = useState<NodeLocation | null>(null)
  const chapterRows = useRef(new Map<string, HTMLLIElement>())
  const allExpanded = book.chapters.length > 0 && book.chapters.every(item => expanded.has(item.id))

  useEffect(() => {
    if (!focusChapterId) return
    setExpanded(previous => new Set([...previous, focusChapterId]))
    chapterRows.current.get(focusChapterId)?.scrollIntoView({ block: 'nearest' })
  }, [focusChapterId])

  function toggleChapter(id: string) {
    setExpanded(previous => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function saveOutline(chapters: Chapter[], message: string) {
    const date = new Date()
    const today = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
    return onChange({ ...book, chapters, updatedAt: today }, message)
  }

  function moveSection(parentId: string, index: number, direction: number) {
    const next = book.chapters.map(chapter => chapter.id === parentId
      ? { ...chapter, sections: shiftItem(chapter.sections, index, direction) } : chapter)
    saveOutline(next, '已调整节顺序')
  }

  const pendingChapter = book.chapters.find(item => item.id === pending?.chapterId)
  const pendingSection = pendingChapter?.sections.find(item => item.id === pending?.sectionId)
  function confirmRemoval() {
    if (!pending || !pendingChapter) return
    const next = pending.sectionId
      ? book.chapters.map(item => item.id === pending.chapterId
        ? { ...item, sections: item.sections.filter(section => section.id !== pending.sectionId) } : item)
      : book.chapters.filter(item => item.id !== pending.chapterId)
    if (saveOutline(next, pending.sectionId ? '已删除节' : '已删除章')) setPending(null)
  }

  function sectionRow(chapter: Chapter, section: Section, ci: number, si: number) {
    return <li key={section.id} className="outline-section">
      <span className="outline-branch" aria-hidden />
      <FileText className="outline-page-icon" size={15} strokeWidth={1.6} aria-hidden />
      <span className="outline-section-no">{ci + 1}.{si + 1}</span>
      <span className="outline-section-title">{section.title}</span>
      <NodeActions name={section.title} index={si} size={chapter.sections.length}
        onEdit={() => onEdit({ kind: 'section', bookId: book.id, chapterId: chapter.id, sectionId: section.id })}
        onMove={direction => moveSection(chapter.id, si, direction)}
        onDelete={() => setPending({ chapterId: chapter.id, sectionId: section.id })} />
    </li>
  }

  return <section className="chapter-outline" aria-label="章节目录">
    <header className="outline-bar">
      <h2><ListTree size={19} strokeWidth={1.9} aria-hidden />章节目录</h2>
      <div className="outline-tools">
        {book.chapters.length > 0 && <button type="button" className="outline-expand"
          onClick={() => setExpanded(allExpanded ? new Set() : new Set(book.chapters.map(item => item.id)))}>
          {allExpanded ? <ChevronsDownUp size={14} aria-hidden /> : <ChevronsUpDown size={14} aria-hidden />}
          {allExpanded ? '收起全部' : '展开全部'}
        </button>}
        <MetisButton type="bordered" size="s" className="outline-create"
          icon={<Plus size={14} aria-hidden />} onClick={() => onEdit({ kind: 'chapter', bookId: book.id })}>新增章</MetisButton>
      </div>
    </header>
    {book.chapters.length ? <ol className="outline-list">
      {book.chapters.map((chapter, ci) => {
        const isOpen = expanded.has(chapter.id)
        const RegionIcon = isOpen ? FolderOpen : Folder
        const Arrow = isOpen ? ChevronDown : ChevronRight
        const regionId = 'outline-sections-' + chapter.id
        return <li className="outline-group" key={chapter.id}
          ref={node => { if (node) chapterRows.current.set(chapter.id, node); else chapterRows.current.delete(chapter.id) }}>
          <div className="outline-chapter-row">
            <button type="button" className="outline-toggle" aria-expanded={isOpen} aria-controls={regionId} onClick={() => toggleChapter(chapter.id)}>
              <Arrow size={14} className="outline-arrow" aria-hidden />
              <RegionIcon size={17} className="outline-folder" strokeWidth={1.75} aria-hidden />
              <span className="outline-chapter-no">第{chineseOrdinal(ci + 1)}章</span>
              <span className="outline-chapter-name">{chapter.title}</span>
              <span className="outline-section-count">{chapter.sections.length} 节</span>
            </button>
            <NodeActions name={chapter.title} size={book.chapters.length} index={ci}
              addSection={() => { setExpanded(previous => new Set([...previous, chapter.id])); onEdit({ kind: 'section', bookId: book.id, chapterId: chapter.id }) }}
              onEdit={() => onEdit({ kind: 'chapter', bookId: book.id, chapterId: chapter.id })}
              onMove={direction => saveOutline(shiftItem(book.chapters, ci, direction), '已调整章顺序')}
              onDelete={() => setPending({ chapterId: chapter.id })} />
          </div>
          <div id={regionId} hidden={!isOpen}>
            {chapter.sections.length
              ? <ol className="outline-section-list">{chapter.sections.map((s, si) => sectionRow(chapter, s, ci, si))}</ol>
              : <div className="outline-empty-section">暂无节<button type="button" onClick={() => onEdit({ kind: 'section', bookId: book.id, chapterId: chapter.id })}>新增节</button></div>}
          </div>
        </li>
      })}
    </ol> : <div className="outline-empty">
      <ListTree size={29} strokeWidth={1.4} aria-hidden />
      <strong>暂无章节</strong>
      <span>点击「新增章」录入本册目录</span>
    </div>}
    {pendingChapter && <MetisDialog open width={420} title={pendingSection ? '删除节' : '删除章'} okText="删除" cancelText="取消"
      okButtonProps={{ danger: true }} onCancel={() => setPending(null)} onOk={confirmRemoval}>
      <div className="outline-remove-copy">确认删除「{pendingSection?.title ?? pendingChapter.title}」？
        {!pendingSection && pendingChapter.sections.length > 0 && '章内的 ' + pendingChapter.sections.length + ' 节将一并删除。'}
      </div>
    </MetisDialog>}
  </section>
}
