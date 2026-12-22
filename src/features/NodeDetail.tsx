import { useState } from 'react'
import { MetisButton } from '@yuanfudao/metis-web-component/dist/MetisButton'
import { MetisCheckbox } from '@yuanfudao/metis-web-component/dist/MetisCheckbox'
import { MetisDialog } from '@yuanfudao/metis-web-component/dist/MetisDialog'
import { MetisInput } from '@yuanfudao/metis-web-component/dist/MetisInput'
import { MetisSelect } from '@yuanfudao/metis-web-component/dist/MetisSelect'
import { MetisTabs } from '@yuanfudao/metis-web-component/dist/MetisTabs'
import { ArrowLeft, Plus } from 'lucide-react'
import { bookTitle, editionTitle, knowledgePool, setNodeKnowledge } from '../services/catalog'
import { transferNode, type NodeDestination, type NodeSelection, type TransferMode } from '../services/nodeOperations'
import { resourceKinds, type Book, type CatalogData, type ResourceItem, type ResourceKind } from '../types'
import type { EditorTarget } from './CatalogDialogs'
import './node-detail.css'

interface DetailProps {
  book: Book
  chapterId: string
  sectionId?: string
  data: CatalogData
  onEdit: (target: EditorTarget) => void
  onSave: (next: CatalogData, selection: NodeSelection, message: string) => boolean
  onBack: () => void
}

function TransferDialog({ data, book, selection, sourceTitle, mode, onSave, onClose }: {
  data: CatalogData; book: Book; selection: NodeSelection; sourceTitle: string
  mode: TransferMode; onSave: DetailProps['onSave']; onClose: () => void
}) {
  const [bookId, setBookId] = useState(book.id)
  const [nodeValue, setNodeValue] = useState<string>()
  const [error, setError] = useState('')
  const isCopy = mode === 'copy'
  const isSection = Boolean(selection.sectionId)
  const action = isCopy ? '复制' : '合并'
  const compatible = data.books.filter(item => item.stage === book.stage && item.subject === book.subject)
  const targetBook = compatible.find(item => item.id === bookId)!
  const bookOptions = compatible.map(item => {
    const edition = data.editions.find(row => row.id === item.editionId)!
    return { value: item.id, label: editionTitle(edition) + ' ' + bookTitle(item) }
  })
  const needNode = !isCopy || isSection
  const targetKind = !isCopy && isSection ? '节' : '章'
  const nodes = targetBook.chapters.flatMap((chapter, ci) => {
    if (targetKind === '节') {
      return chapter.sections.filter(section => !(bookId === selection.bookId
        && chapter.id === selection.chapterId && section.id === selection.sectionId)).map(section => ({
        value: section.id, label: (ci + 1) + '.' + (chapter.sections.indexOf(section) + 1) + ' ' + chapter.title + ' / ' + section.title,
        chapterId: chapter.id, sectionId: section.id as string | undefined,
      }))
    }
    if (!isCopy && bookId === selection.bookId && chapter.id === selection.chapterId) return []
    return [{ value: chapter.id, label: (ci + 1) + ' ' + chapter.title, chapterId: chapter.id, sectionId: undefined }]
  })
  const target = nodes.find(item => item.value === nodeValue)
  const targetLabel = bookOptions.find(option => option.value === bookId)!.label + (target ? ' / ' + target.label : '')
  function submit() {
    const dest: NodeDestination = { bookId, chapterId: target?.chapterId, sectionId: target?.sectionId }
    try {
      const result = transferNode(data, selection, dest, mode)
      if (onSave(result.data, result.selection, '已' + action + '到「' + targetLabel + '」')) onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败，请重新选择目标。')
    }
  }
  return <MetisDialog open title={action + '到其他章节'} width={530} maskClosable={false}
    okText={isCopy ? '确认复制' : '合并并删除源章节'} cancelText="取消" onCancel={onClose} onOk={submit}
    okButtonProps={{ danger: !isCopy, disabled: needNode && !target }}>
    <div className="node-dialog">
      <div className="node-context">源章节　{bookTitle(book)} / {sourceTitle}</div>
      <label htmlFor="transfer-book">目标分册</label>
      <MetisSelect id="transfer-book" value={bookId} options={bookOptions} showSearch optionFilterProp="label"
        onChange={id => { setBookId(id); setNodeValue(undefined); setError('') }} />
      {needNode && <>
        <label htmlFor="transfer-node">目标{targetKind}</label>
        <MetisSelect id="transfer-node" value={nodeValue} options={nodes} placeholder={'请选择目标' + targetKind}
          showSearch optionFilterProp="label" notFoundContent={'该分册暂无可选的' + targetKind} onChange={setNodeValue} />
      </>}
      <p className={'node-impact' + (isCopy ? '' : ' destructive')}>{isCopy
        ? '副本将追加到目标目录末尾，保留源章节、课时及资源关联。'
        : '合并后将删除源章节。目标保留原名称、类型和状态，课时相加，资源关联按 ID 合并。' + (isSection ? '' : '源章中的节将追加到目标章。')}</p>
      {error && <p role="alert">{error}</p>}
    </div>
  </MetisDialog>
}

export function NodeDetail(props: DetailProps) {
  return <DetailBody key={props.book.id + '/' + props.chapterId + '/' + (props.sectionId ?? '')} {...props} />
}

function DetailBody({ book, chapterId, sectionId, data, onEdit, onSave, onBack }: DetailProps) {
  const [kind, setKind] = useState<ResourceKind>('知识点')
  const [mode, setMode] = useState<TransferMode>()
  const [adding, setAdding] = useState(false)
  const [pointIds, setPointIds] = useState<string[]>([])
  const [pointQuery, setPointQuery] = useState('')
  const [removing, setRemoving] = useState<ResourceItem>()
  const ci = book.chapters.findIndex(item => item.id === chapterId)
  const chapter = book.chapters[ci]
  const si = chapter?.sections.findIndex(item => item.id === sectionId) ?? -1
  const section = chapter?.sections[si]
  const node = sectionId ? section : chapter
  if (!node) return <div className="node-pane node-not-found">章节已变更。<MetisButton onClick={onBack}>返回教材</MetisButton></div>
  const selection: NodeSelection = { bookId: book.id, chapterId, sectionId }
  const number = section ? (ci + 1) + '.' + (si + 1) : String(ci + 1)
  const title = number + ' ' + node.title
  const state = node.status ?? book.status
  const facts = [
    ['ID', node.id], ['入库顺序', node.entryOrder?.toString() ?? '未记录'], ['章节序号', number],
    ['章节名称', node.title], ['章节类型', node.type ?? '正式章节'], ['所需课时数', node.hours?.toString() ?? '未填写'], ['上下线状态', state],
  ]
  const resources = node.links?.[kind] ?? []
  const linked = node.links?.知识点 ?? []
  const candidates = knowledgePool(book.stage, book.subject).filter(item => !linked.some(point => point.id === item.id))
  const choices = candidates.filter(item => (item.name + item.id).includes(pointQuery.trim()))
  function savePoints(points: ResourceItem[], message: string) {
    return onSave(setNodeKnowledge(data, book.id, chapterId, sectionId, points), selection, message)
  }
  const table = <div className="node-link-body">
    {kind === '知识点' && <div className="node-link-tools"><MetisButton type="link" size="s" icon={<Plus size={14}/>}
      onClick={() => { setPointIds([]); setPointQuery(''); setAdding(true) }}>关联知识点</MetisButton></div>}
    <div className="node-table-wrap"><table className="node-table">
      <thead><tr><th>{kind}ID</th><th>{kind}名称</th><th>状态</th>{kind === '知识点' && <th>操作</th>}</tr></thead>
      <tbody>{resources.map(item => <tr key={item.id}>
        <td>{item.id}</td><td>{item.name}</td><td>{item.status === '草稿' ? '草稿' : '已上线'}</td>
        {kind === '知识点' && <td><button type="button" className="node-remove" aria-label={'移除' + item.name} onClick={() => setRemoving(item)}>移除</button></td>}
      </tr>)}{!resources.length && <tr><td className="node-empty" colSpan={kind === '知识点' ? 4 : 3}>暂无关联{kind}</td></tr>}</tbody>
    </table></div>
    {resources.length > 0 && <div className="node-total">共 {resources.length} 条数据</div>}
  </div>
  return <div className="node-detail">
    <section className="node-pane node-title-pane">
      <div className="node-section-title"><h2><span>[章节]</span> {title}</h2>
        <button type="button" className="node-back" onClick={onBack}><ArrowLeft size={14}/>返回教材</button></div>
      <div className="node-transfer-tools">
        <MetisButton type="bordered" onClick={() => setMode('merge')}>合并到其他章节</MetisButton>
        <MetisButton type="bordered" onClick={() => setMode('copy')}>复制到其他章节</MetisButton>
      </div>
    </section>
    <section className="node-pane">
      <header className="node-pane-bar"><h3>基本信息</h3><MetisButton type="bordered" size="s"
        onClick={() => onEdit(sectionId ? { kind: 'section', ...selection } : { kind: 'chapter', bookId: book.id, chapterId })}>编辑</MetisButton></header>
      <dl className="node-facts">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
    </section>
    <section className="node-pane node-resource-pane" aria-label="关联资源">
      <MetisTabs activeKey={kind} onChange={v => setKind(v as ResourceKind)}
        items={resourceKinds.map(key => ({ key, label: '关联' + key, children: key === kind ? table : null }))} />
    </section>
    {adding && <MetisDialog open title="关联知识点" width={450} okText="确认关联" cancelText="取消" maskClosable={false}
      onCancel={() => setAdding(false)} okButtonProps={{ disabled: !pointIds.length }} onOk={() => {
        if (savePoints([...linked, ...candidates.filter(item => pointIds.includes(item.id))], '知识点关联已保存')) setAdding(false)
      }}>
      <div className="node-dialog"><div className="node-context">{book.stage} / {book.subject} / {title}</div>
        <label htmlFor="node-add-points">选择知识点</label>
        <MetisInput id="node-add-points" value={pointQuery} placeholder="搜索名称或 ID" onChange={e => setPointQuery(e.target.value)}/>
        <div className="node-point-list">{choices.map(item => <MetisCheckbox key={item.id} checked={pointIds.includes(item.id)}
          onChange={event => setPointIds(prev => event.target.checked ? [...new Set([...prev, item.id])] : prev.filter(id => id !== item.id))}>
          {item.name}<small>{item.id}</small>
        </MetisCheckbox>)}</div>
        {!choices.length && <p>{candidates.length ? '没有匹配的知识点。' : '当前学科暂无可添加的示例知识点。'}</p>}
      </div>
    </MetisDialog>}
    {removing && <MetisDialog open title="移除知识点关联" width={440} cancelText="取消" okText="确认移除" okButtonProps={{ danger: true }}
      onCancel={() => setRemoving(undefined)} onOk={() => {
        if (savePoints(linked.filter(item => item.id !== removing.id), '已移除知识点关联')) setRemoving(undefined)
      }}><p>确认从「{node.title}」移除知识点「{removing.name}」？</p></MetisDialog>}
    {mode && <TransferDialog data={data} book={book} selection={selection} sourceTitle={title} mode={mode} onSave={onSave} onClose={() => setMode(undefined)} />}
  </div>
}
