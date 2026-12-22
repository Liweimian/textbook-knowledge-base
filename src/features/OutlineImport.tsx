import { useRef, useState } from 'react'
import { FileSpreadsheet, Upload, X } from 'lucide-react'
import type { Chapter } from '../types'
import { readOutlineFile, templateBlob } from './outlineWorkbook'
import './outline-import.css'

export interface OutlineImportResult {
  chapters: Chapter[] | null
  error: string
  loading: boolean
}
const initial: OutlineImportResult = { chapters: null, error: '', loading: false }

export function OutlineImport({ onChange }: { onChange: (value: OutlineImportResult) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const request = useRef(0)
  const [name, setName] = useState('')
  const [result, setResult] = useState(initial)

  function update(value: OutlineImportResult) {
    setResult(value)
    onChange(value)
  }
  async function select(file?: File) {
    if (!file) return
    const current = ++request.current
    setName(file.name)
    update({ ...initial, loading: true })
    try {
      const chapters = await readOutlineFile(file)
      if (current === request.current) update({ ...initial, chapters })
    } catch (error) {
      if (current === request.current) update({ ...initial, error: error instanceof Error ? error.message : '文件读取失败，请重新选择。' })
    }
  }
  function remove() {
    ++request.current
    setName('')
    update(initial)
  }
  function downloadTemplate() {
    const url = URL.createObjectURL(templateBlob())
    const link = document.createElement('a')
    link.href = url
    link.download = '教材章节目录模板.xlsx'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const sections = result.chapters?.reduce((n, chapter) => n + chapter.sections.length, 0) ?? 0
  return <section className="outline-import" aria-labelledby="outline-import-label">
    <div className="outline-import-heading"><strong id="outline-import-label">详细信息</strong><button type="button" onClick={downloadTemplate}>下载模板</button></div>
    <input type="file" ref={input} hidden accept=".xls,.xlsx" aria-label="选择章节目录文件" onChange={event => {
      void select(event.currentTarget.files?.[0]); event.currentTarget.value = ''
    }} />
    <div className="outline-file-actions"><button type="button" className="outline-file-pick" onClick={() => input.current?.click()}><Upload size={15}/>{name ? '重新选择文件' : '选择文件'}</button><span>XLS / XLSX</span></div>
    {name && <div className="outline-file-info"><FileSpreadsheet size={16}/><span title={name}>{name}</span><button type="button" aria-label="移除已选文件" onClick={remove}><X size={15}/></button></div>}
    {result.loading && <p role="status">正在读取章节目录…</p>}
    {result.error && <p className="outline-file-error" role="alert">{result.error}</p>}
    {result.chapters && <p className="outline-file-ready" role="status">已读取 {result.chapters.length} 章、{sections} 节，保存后写入本册目录。</p>}
    <p>读取第一张工作表，最多 2000 条非空数据。每行一节，章名称留空时沿用上一行。</p>
  </section>
}
