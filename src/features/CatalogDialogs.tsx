import { useId, useState, type ReactNode } from 'react'
import { MetisDialog } from '@yuanfudao/metis-web-component/dist/MetisDialog'
import { MetisInput } from '@yuanfudao/metis-web-component/dist/MetisInput'
import { MetisSelect } from '@yuanfudao/metis-web-component/dist/MetisSelect'
import { bookTitle, createId, editionTitle, validateBook } from '../services/catalog'
import { bookStatuses, courseTypes, stages, subjectsByStage, terms, type Book, type BookStatus, type CatalogData, type Edition, type Stage, type Term } from '../types'
import { OutlineImport, type OutlineImportResult } from './OutlineImport'
import './dialogs.css'

type BookTarget = { kind: 'book'; editionId?: string; bookId?: string }
type EditionTarget = { kind: 'edition'; editionId?: string }
type NodeTarget =
  | { kind: 'chapter'; bookId: string; chapterId?: string }
  | { kind: 'section'; bookId: string; chapterId: string; sectionId?: string }
export type EditorTarget = BookTarget | EditionTarget | NodeTarget

export interface EditorSelection {
  editionId: string
  bookId?: string
  chapterId?: string
  sectionId?: string
}
interface CommonProps {
  data: CatalogData
  stage: Stage
  subject: string
  onClose: () => void
  onSave: (next: CatalogData, selection: EditorSelection) => void
}
type Props<T> = CommonProps & { target: T }

function Field({ id, label, children, required }: { id: string; label: string; children: ReactNode; required?: boolean }) {
  return <div className="catalog-field"><label htmlFor={id}>{required && <span aria-hidden="true" className="catalog-required">*</span>}{label}</label>{children}</div>
}

function Dialog({ title, context, onClose, submit, error, children, action = '保存', bookForm, busy }: {
  title: string; context?: string; onClose: () => void; submit: () => void
  error: string; children: ReactNode; action?: string; bookForm?: boolean; busy?: boolean
}) {
  const formId = useId()
  return (
    <MetisDialog open title={title} width={bookForm ? 490 : 480} onCancel={onClose} maskClosable={false}
      cancelText="取消" okText={action} okButtonProps={{ form: formId, htmlType: 'submit', disabled: busy }}>
      <form className={'catalog-form' + (bookForm ? ' catalog-book-form' : '')} id={formId}
        onSubmit={event => { event.preventDefault(); if (!busy) submit() }}>
        {context && <div className="catalog-form-context">{context}</div>}
        {children}
        {error && <div role="alert" className="catalog-form-error">{error}</div>}
      </form>
    </MetisDialog>
  )
}

interface EditionDraft { name: string; year: string }

function EditionFields({ draft, setDraft }: {
  draft: EditionDraft; setDraft: (draft: EditionDraft) => void
}) {
  return (
    <div className="catalog-form-row">
      <Field id="edition-name" label="版本名称">
        <MetisInput id="edition-name" value={draft.name} maxLength={60} placeholder="如：人教A版"
          onChange={e => setDraft({ ...draft, name: e.target.value })} />
      </Field>
      <Field id="edition-year" label="版次">
        <MetisInput id="edition-year" value={draft.year} inputMode="numeric" maxLength={4} placeholder="如：2015"
          onChange={e => setDraft({ ...draft, year: e.target.value })} />
      </Field>
    </div>
  )
}

function prepareEdition(draft: EditionDraft, editions: Edition[], stage: Stage, subject: string, currentId?: string): Edition | string {
  const name = draft.name.trim()
  if (!name) return '请填写教材版本名称'
  if (!/^[1-9]\d{3}$/.test(draft.year)) return '请填写四位数字的版次年份'
  const year = Number(draft.year)
  if (editions.some(item => item.id !== currentId && item.stage === stage && item.subject === subject && item.name === name && item.year === year)) {
    return '当前学科已有相同名称和年份的教材版本'
  }
  return { id: currentId ?? createId(), name, year, stage, subject }
}

function updateById<T extends { id: string }>(list: T[], value: T): T[] {
  return list.some(item => item.id === value.id)
    ? list.map(item => item.id === value.id ? value : item)
    : [...list, value]
}

function localDate() {
  const date = new Date()
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

function EditionEditor({ target, stage, subject, data, onSave, onClose }: Props<EditionTarget>) {
  const edition = data.editions.find(item => item.id === target.editionId)
  const [draft, setDraft] = useState<EditionDraft>({ name: edition?.name ?? '', year: edition?.year.toString() ?? '' })
  const [error, setError] = useState('')
  function submit() {
    const next = prepareEdition(draft, data.editions, stage, subject, edition?.id)
    if (typeof next === 'string') return setError(next)
    onSave({ ...data, editions: updateById(data.editions, next) }, { editionId: next.id })
  }
  return <Dialog title={edition ? '编辑教材版本' : '新建教材版本'} context={stage + ' / ' + subject}
    error={error} onClose={onClose} submit={submit}>
    <EditionFields draft={draft} setDraft={setDraft} />
  </Dialog>
}

const newEditionValue = '__new_edition__'
const gradeOptions: Record<'小学' | '初中', string[]> = {
  小学: ['一年级', '二年级', '三年级', '四年级', '五年级', '六年级'],
  初中: ['七年级', '八年级', '九年级'],
}
const optionsFor = (values: readonly string[]) => values.map(value => ({ label: value, value }))

function BookEditor({ target, stage: initialStage, subject: initialSubject, data, onSave, onClose }: Props<BookTarget>) {
  const current = data.books.find(item => item.id === target.bookId)
  const [stage, setStage] = useState(current?.stage ?? initialStage)
  const [subject, setSubject] = useState(current?.subject ?? initialSubject)
  const editions = data.editions.filter(item => item.stage === stage && item.subject === subject)
  const existing = editions.find(item => item.id === (current?.editionId ?? target.editionId)) ?? editions[0]
  const [selectedName, setSelectedName] = useState(existing?.name ?? newEditionValue)
  const [customName, setCustomName] = useState('')
  const [year, setYear] = useState(existing?.year.toString() ?? '')
  const [courseType, setType] = useState(current?.courseType ?? '必修')
  const [volume, setVolume] = useState(current?.volume ?? '')
  const [grade, setGrade] = useState(current?.grade)
  const [term, setTerm] = useState<Term>(current?.term ?? '上册')
  const [upload, setUpload] = useState<OutlineImportResult>({ chapters: null, error: '', loading: false })
  const [error, setError] = useState('')
  const isHigh = stage === '高中'
  const subjectsFor = (value: Stage) => [...new Set([...subjectsByStage[value], ...data.editions.filter(e => e.stage === value).map(e => e.subject)])]
  function changeContext(nextStage: Stage, nextSubject: string) {
    const first = data.editions.find(e => e.stage === nextStage && e.subject === nextSubject)
    setStage(nextStage)
    setSubject(nextSubject)
    setSelectedName(first?.name ?? newEditionValue)
    setCustomName('')
    setYear(first?.year.toString() ?? '')
    setType('必修')
    setVolume('')
    setGrade(undefined)
    setTerm('上册')
    setError('')
  }
  function submit() {
    if (upload.loading || upload.error) return setError(upload.error || '请等待详细信息解析完成')
    const name = (selectedName === newEditionValue ? customName : selectedName).trim()
    const edition = editions.find(item => item.name === name && String(item.year) === year)
      ?? prepareEdition({ name, year }, data.editions, stage, subject)
    if (typeof edition === 'string') return setError(edition)
    const nextEditions = updateById(data.editions, edition)
    const next: Book = {
      ...current, id: current?.id ?? createId(), stage, subject, editionId: edition.id,
      sourceTitle: stage === '初中' && current?.editionId === edition.id && current.grade === grade && current.term === term
        ? current.sourceTitle : undefined,
      ...(isHigh ? { courseType, volume: volume.trim() } : { volume: '', grade, term }),
      chapters: current?.chapters ?? upload.chapters ?? [], status: current?.status ?? '草稿', updatedAt: localDate(),
    }
    const errorText = validateBook(next, { ...data, editions: nextEditions })
    if (errorText) return setError(errorText)
    onSave({ editions: nextEditions, books: updateById(data.books, next) }, { editionId: edition.id, bookId: next.id })
  }
  return (
    <Dialog title={current ? '编辑教材' : '新建教材'} bookForm error={error} onClose={onClose} submit={submit} action="确定"
      busy={upload.loading || Boolean(upload.error)}>
      <Field id="book-stage" label="阶段学科" required>
        <div className="catalog-editor-context">
          <MetisSelect id="book-stage" aria-label="学段" aria-required value={stage} options={optionsFor(stages)} disabled={Boolean(current)}
            onChange={(s: Stage) => changeContext(s, subjectsFor(s).includes(subject) ? subject : subjectsFor(s)[0])} />
          <MetisSelect id="book-subject" aria-label="学科" aria-required value={subject} options={optionsFor(subjectsFor(stage))}
            disabled={Boolean(current)} onChange={value => changeContext(stage, value)} />
        </div>
      </Field>
      <Field id="book-edition" label="教材版本" required>
        <div className="catalog-version-inputs">
          <MetisSelect id="book-edition" value={selectedName} aria-required options={[
            ...optionsFor([...new Set(editions.map(item => item.name))]),
            {label: '＋ 新增版本名称', value: newEditionValue},
          ]} onChange={name => { setSelectedName(name); setYear(editions.find(e => e.name === name)?.year.toString() ?? '') }} />
          {selectedName === newEditionValue && <MetisInput id="book-new-edition" aria-label="新版本名称" aria-required maxLength={60}
            placeholder="输入版本名称，如：人教A版" value={customName} onChange={e => setCustomName(e.target.value)} />}
        </div>
      </Field>
      {isHigh ? <>
        <Field id="book-type" label="课程类型" required>
          <MetisSelect id="book-type" aria-required value={courseType} options={optionsFor(courseTypes)} onChange={setType} />
        </Field>
        <Field id="book-volume" label="册数" required>
          <MetisInput id="book-volume" aria-required placeholder={courseType === '选修' ? '如：选择性必修第二册、选修1-1' : '如：必修第一册、必修第二册'} maxLength={80}
            value={volume} onChange={e => setVolume(e.target.value)} />
        </Field>
      </> : <>
        <Field id="book-grade" label="年级" required>
          <MetisSelect id="book-grade" aria-required placeholder="选择年级" value={grade} options={optionsFor(gradeOptions[stage])} onChange={setGrade} />
        </Field>
        <Field id="book-term" label="册数" required>
          <MetisSelect id="book-term" aria-required value={term} options={optionsFor(terms)} onChange={setTerm} />
        </Field>
      </>}
      <Field id="book-year" label="版次" required>
        <MetisInput id="book-year" aria-required value={year} inputMode="numeric" maxLength={4} placeholder="请输入四位年份"
          onChange={e => setYear(e.target.value)} />
      </Field>
      {!current && <OutlineImport onChange={setUpload} />}
    </Dialog>
  )
}

function NodeEditor({ target, data, stage, subject, onSave, onClose }: Props<NodeTarget>) {
  const book = data.books.find(item => item.id === target.bookId)
  const chapter = book?.chapters.find(item => item.id === target.chapterId)
  const section = target.kind === 'section' ? chapter?.sections.find(item => item.id === target.sectionId) : undefined
  const isChapter = target.kind === 'chapter'
  const node = isChapter ? chapter : section
  const noun = isChapter ? '章' : '节'
  const [name, setName] = useState(node?.title ?? '')
  const [nodeType, setNodeType] = useState<'正式章节'|'补充章节'>(node?.type ?? '正式章节')
  const [hours, setHours] = useState(node?.hours?.toString() ?? '')
  const [status, setStatus] = useState<BookStatus | ''>(node?.status ?? '')
  const [error, setError] = useState('')
  if (!book || (!isChapter && !chapter)) return null
  const currentBook = book
  const edition = data.editions.find(item => item.id === book.editionId)
  const context = [stage + subject, edition ? editionTitle(edition) : '', bookTitle(book), isChapter ? '' : chapter?.title].filter(Boolean).join(' / ')
  function submit() {
    const title = name.trim()
    if (!title) return setError('请填写' + noun + '名称')
    const id = node?.id ?? createId()
    const numberOfHours = hours.trim() ? Number(hours) : undefined
    if (numberOfHours !== undefined && (!Number.isFinite(numberOfHours) || numberOfHours < 0)) return setError('所需课时数应为非负数字')
    const siblings = isChapter ? currentBook.chapters : chapter!.sections
    const entryOrder = node ? node.entryOrder : siblings.reduce((max, item) => Math.max(max, item.entryOrder ?? 0), 0) + 1
    const fields = { ...node, id, title, type: nodeType, hours: numberOfHours, status: status || undefined, entryOrder }
    const nextChapter = isChapter
      ? { ...fields, sections: chapter?.sections ?? [] }
      : { ...chapter!, sections: updateById(chapter!.sections, fields) }
    const nextBook = { ...currentBook, chapters: updateById(currentBook.chapters, nextChapter), updatedAt: localDate() }
    onSave({ ...data, books: updateById(data.books, nextBook) }, {
      editionId: currentBook.editionId, bookId: currentBook.id,
      chapterId: nextChapter.id, sectionId: isChapter ? undefined : id,
    })
  }
  return <Dialog title={(node ? '编辑' : '新增') + noun} context={context} error={error} onClose={onClose} submit={submit}>
    <Field id="node-name" label={noun + '名称'}>
      <MetisInput autoFocus id="node-name" value={name} onChange={e => setName(e.target.value)} maxLength={180} placeholder={'请输入' + noun + '名称'} />
    </Field>
    <div className="catalog-form-row">
      <Field id="node-type" label="章节类型">
        <MetisSelect id="node-type" value={nodeType} onChange={setNodeType} options={optionsFor(['正式章节','补充章节'])} />
      </Field>
      <Field id="node-hours" label="所需课时数">
        <MetisInput id="node-hours" type="number" min={0} step="any" placeholder="选填" value={hours} onChange={e => setHours(e.target.value)} />
      </Field>
    </div>
    <Field id="node-status" label="上下线状态">
      <MetisSelect id="node-status" value={status} onChange={setStatus}
        options={[{ label: '继承教材状态（' + currentBook.status + '）', value: '' }, ...optionsFor(bookStatuses)]} />
    </Field>
  </Dialog>
}

export function CatalogDialogs({ target, ...common }: Props<EditorTarget | null>) {
  if (!target) return null
  const key = JSON.stringify([target, common.stage, common.subject])
  if (target.kind === 'edition') return <EditionEditor key={key} {...common} target={target} />
  if (target.kind === 'book') return <BookEditor key={key} {...common} target={target} />
  return <NodeEditor key={key} {...common} target={target} />
}
