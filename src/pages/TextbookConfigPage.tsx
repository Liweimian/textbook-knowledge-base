import { MetisButton } from '@yuanfudao/metis-web-component/dist/MetisButton'
import { MetisDialog } from '@yuanfudao/metis-web-component/dist/MetisDialog'
import { MetisInput } from '@yuanfudao/metis-web-component/dist/MetisInput'
import { MetisSelect } from '@yuanfudao/metis-web-component/dist/MetisSelect'
import { Download, MapPin, Plus, School, Search, Upload } from 'lucide-react'
import { useState } from 'react'
import { ConfigEditor } from '../features/textbook-config/ConfigEditor'
import {
  ConfigImport,
  downloadConfigTemplate,
} from '../features/textbook-config/ConfigImport'
import {
  effectiveRecords,
  grades,
  loadConfigs,
  regions,
  saveConfigs,
  schools,
  upsertConfigs,
  years,
  type ConfigRecord,
} from '../features/textbook-config/model'
import {
  RegionSelector,
  isRegionInSelection,
} from '../features/textbook-config/RegionSelector'
import {
  SchoolConfigImport,
  downloadSchoolTemplate,
} from '../features/textbook-config/SchoolConfigImport'
import { SchoolWorkspace } from '../features/textbook-config/SchoolWorkspace'
import { stages, subjectsByStage, type Stage } from '../types'
import './textbook-config.css'
const options = (values: readonly string[]) =>
  values.map((value) => ({ label: value, value }))
interface Row extends ConfigRecord {
  schoolId?: string
  source: string
}
function readData() {
  try {
    return { records: loadConfigs() }
  } catch (e) {
    return { error: e instanceof Error ? e.message : '读取失败' }
  }
}
export function TextbookConfigPage({ scope }: { scope: 'region' | 'school' }) {
  return scope === 'school' ? (
    <SchoolWorkspace>
      {(id) => <ConfigWorkspace key={id} scope="school" schoolId={id} />}
    </SchoolWorkspace>
  ) : (
    <ConfigWorkspace scope="region" />
  )
}
function ConfigWorkspace({
  scope,
  schoolId,
}: {
  scope: 'region' | 'school'
  schoolId?: string
}) {
  const [initial] = useState(readData)
  const [records, setRecords] = useState(initial.records ?? [])
  const [query, setQuery] = useState('')
  const [term, setTerm] = useState('')
  const [year, setYear] = useState(years[0])
  const [stage, setStage] = useState<Stage>('高中')
  const [subject, setSubject] = useState('')
  const [grade, setGrade] = useState('')
  const [filterTarget, setFilterTarget] = useState('')
  const [applied, setApplied] = useState({
    query: '',
    term: '',
    year: years[0],
    stage: '高中' as Stage,
    subject: '',
    grade: '',
    filterTarget: '',
  })
  const [view, setView] = useState('effective')
  const [editor, setEditor] = useState<{ record?: ConfigRecord } | null>(null)
  const [importing, setImporting] = useState(false)
  const [error, setError] = useState(initial.error ?? '')
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState<ConfigRecord | null>(null)
  const isSchool = scope === 'school'
  const targets = isSchool ? schools.filter((s) => s.id === schoolId) : regions
  const nameOf = (id: string) => targets.find((t) => t.id === id)?.name ?? id
  const matchesTarget = (id: string) => {
    const t = targets.find((t) => t.id === id)
    return (
      (isSchool
        ? !applied.filterTarget || applied.filterTarget === id
        : isRegionInSelection(id, applied.filterTarget)) &&
      (!applied.query ||
        [id, t?.name]
          .join(' ')
          .toLowerCase()
          .includes(applied.query.toLowerCase()))
    )
  }
  const own = records
    .filter((r) => r.scope === scope && (!isSchool || r.targetId === schoolId))
    .map((r) => ({ ...r, source: isSchool ? '学校配置' : '区域配置' }))
  const allRows: Row[] =
    isSchool && view === 'effective'
      ? effectiveRecords(records, schoolId!)
      : own
  const rows = allRows.filter(
    (r) =>
      matchesTarget(r.schoolId ?? r.targetId) &&
      r.year === applied.year &&
      r.stage === applied.stage &&
      (!applied.subject || r.subject === applied.subject) &&
      (!applied.grade || r.grade === applied.grade) &&
      (applied.stage === '高中' || !applied.term || r.term === applied.term)
  )
  function persist(next: ConfigRecord[], text: string) {
    try {
      saveConfigs(next)
      setRecords(next)
      setError('')
      setMessage(text)
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败')
      return false
    }
  }
  function save(incoming: ConfigRecord[]) {
    try {
      const next = upsertConfigs(records, incoming)
      if (!persist(next, `已保存 ${incoming.length} 条教材配置`)) return false
      setEditor(null)
      setImporting(false)
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败')
      return false
    }
  }
  function edit(row: Row) {
    const targetId = row.schoolId ?? row.targetId
    setEditor({
      record:
        row.source === '区域配置' && isSchool
          ? {
              ...row,
              id: crypto.randomUUID(),
              scope: 'school',
              targetId,
              enabled: true,
            }
          : row,
    })
  }
  function remove() {
    if (!pending) return
    if (
      persist(
        records.filter((r) => r.id !== pending.id),
        '配置已删除'
      )
    )
      setPending(null)
  }
  return (
    <>
      <header className="global-header">
        <div className="global-inner">
          <div className="brand">
            <b>飞象星球</b>
          </div>
          <nav className="original-nav">
            <span>作业列表</span>
            <span>题单管理</span>
            <span className="config-nav-current">作业配置</span>
          </nav>
        </div>
      </header>
      <main className="config-page">
        <div className="page-heading">
          <div>
            <nav className="breadcrumb">
              <a href="#/">首页</a>
              <span>/</span>
              <span>{isSchool ? '学校配置' : '区域配置'}</span>
            </nav>
            <div className="title-line">
              <h1>教材配置</h1>
            </div>
          </div>
          <div className="config-scope">
            <a
              className={!isSchool ? 'selected' : ''}
              href="#/homework-config/region/textbook"
            >
              <MapPin size={15} />
              区域配置
            </a>
            <a
              className={isSchool ? 'selected' : ''}
              href="#/homework-config/school/textbook"
            >
              <School size={15} />
              学校配置
            </a>
          </div>
        </div>
        <section className="config-filters panel">
          <div className="config-filter-row">
            {!isSchool&&<div className="config-target-search"><label>区域</label><RegionSelector value={filterTarget} allowParent onChange={id=>{setFilterTarget(id);setQuery('')}}/></div>}
            <div>
              <label>学年</label>
              <MetisSelect
                aria-label="学年筛选"
                value={year}
                options={options(years)}
                onChange={setYear}
              />
            </div>
            <div>
              <label>学段</label>
              <MetisSelect
                aria-label="学段筛选"
                value={stage}
                options={options(stages)}
                onChange={(s: Stage) => {
                  setStage(s)
                  setGrade('')
                  setSubject('')
                  setTerm('')
                }}
              />
            </div>
            <div>
              <label>科目</label>
              <MetisSelect
                aria-label="科目筛选"
                value={subject}
                options={[
                  { label: '全部科目', value: '' },
                  ...options(subjectsByStage[stage]),
                ]}
                onChange={setSubject}
              />
            </div>
            {stage !== '高中' && (
              <>
                <div>
                  <label>年级</label>
                  <MetisSelect
                    aria-label="年级筛选"
                    value={grade}
                    options={[
                      { label: '全部年级', value: '' },
                      ...options(grades[stage]),
                    ]}
                    onChange={setGrade}
                  />
                </div>
              </>
            )}
            <div>
              <label>学期</label>
              <MetisSelect
                aria-label="学期筛选"
                value={stage === '高中' ? '' : term}
                disabled={stage === '高中'}
                options={[
                  { label: '全部学期', value: '' },
                  ...options(['全年', '上学期', '下学期']),
                ]}
                onChange={setTerm}
              />
            </div>
            <MetisButton
              type="primary"
              icon={<Search size={15} />}
              onClick={() =>
                setApplied({
                  query,
                  term,
                  year,
                  stage,
                  subject,
                  grade,
                  filterTarget,
                })
              }
            >
              搜索
            </MetisButton>
            <MetisButton
              type="text"
              onClick={() => {
                setQuery('')
                setFilterTarget('')
                setSubject('')
                setGrade('')
                setTerm('')
                setYear(years[0])
                setApplied({
                  query: '',
                  term: '',
                  year: years[0],
                  stage,
                  subject: '',
                  grade: '',
                  filterTarget: '',
                })
              }}
            >
              重置
            </MetisButton>
          </div>
        </section>
        <section className="config-results panel">
          <div className="config-result-bar">
            <div className="config-view">
              {isSchool ? (
                <>
                  <button
                    className={view === 'effective' ? 'active' : ''}
                    onClick={() => setView('effective')}
                  >
                    实际使用教材
                  </button>
                  <button
                    className={view === 'own' ? 'active' : ''}
                    onClick={() => setView('own')}
                  >
                    学校自配记录
                  </button>
                </>
              ) : (
                <h2>区域教材配置</h2>
              )}
              <span>{rows.length} 条</span>
            </div>
            <div className="config-toolbar">
              <MetisButton
                type="link"
                icon={<Download size={15} />}
                onClick={() =>
                  isSchool
                    ? downloadSchoolTemplate(schoolId!, stage)
                    : downloadConfigTemplate(scope)
                }
              >
                下载模板
              </MetisButton>
              <MetisButton
                type="bordered"
                icon={<Upload size={15} />}
                onClick={() => {
                  setError('')
                  setImporting(true)
                }}
              >
                导入
              </MetisButton>
              <MetisButton
                type="primary"
                icon={<Plus size={15} />}
                onClick={() => {
                  setError('')
                  setEditor({})
                }}
              >
                新增配置
              </MetisButton>
            </div>
          </div>
          {error && (
            <div role="alert" className="config-error config-feedback">
              {error}
            </div>
          )}
          {message && (
            <div role="status" className="config-feedback">
              {message}
            </div>
          )}
          <div className="config-table-wrap">
            <table className="config-table">
              <thead>
                <tr>
                  <th>{isSchool ? '学校' : '区域'}</th>
                  <th>学年</th>
                  <th>学段</th>
                  {applied.stage !== '高中' && (
                    <>
                      <th>年级</th>
                      <th>学期</th>
                    </>
                  )}
                  <th>科目</th>
                  <th>{applied.stage === '高中' ? '教材版本' : '教材'}</th>
                  <th>版次</th>
                  {isSchool && <th>生效来源</th>}
                  <th>状态</th>
                  {applied.stage !== '高中' && <th>教材状态</th>}
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={(r.schoolId ?? '') + r.id}>
                    <td>
                      <strong>{nameOf(r.schoolId ?? r.targetId)}</strong>
                      <small>{r.schoolId ?? r.targetId}</small>
                    </td>
                    <td>{r.year}</td>
                    <td>{r.stage}</td>
                    {applied.stage !== '高中' && (
                      <>
                        <td>{r.grade}</td>
                        <td>{r.term}</td>
                      </>
                    )}
                    <td>{r.subject}</td>
                    <td>
                      {applied.stage === '高中'
                        ? r.version
                        : r.textbookName ??
                          `${r.version}(${r.edition}) ${r.grade ?? ''}`}
                    </td>
                    <td>{r.edition}</td>
                    {isSchool && (
                      <td>
                        <span
                          className={
                            'config-source ' +
                            (r.source === '学校配置' ? 'school' : '')
                          }
                        >
                          {r.source}
                        </span>
                        {r.source === '区域配置' && (
                          <small>
                            {regions.find((reg) => reg.id === r.targetId)?.name}
                          </small>
                        )}
                      </td>
                    )}
                    <td>
                      <span
                        className={
                          'config-state ' + (!r.enabled ? 'disabled' : '')
                        }
                      >
                        {r.enabled ? '生效' : '已停用'}
                      </span>
                    </td>
                    {applied.stage !== '高中' && (
                      <td>{r.textbookStatus ?? '已启用'}</td>
                    )}
                    <td>
                      <div className="config-row-actions">
                        <button onClick={() => edit(r)}>
                          {isSchool && r.source === '区域配置'
                            ? '设置学校教材'
                            : '编辑'}
                        </button>
                        {!(isSchool && r.source === '区域配置') && (
                          <>
                            <button
                              onClick={() =>
                                persist(
                                  records.map((item) =>
                                    item.id === r.id
                                      ? { ...item, enabled: !item.enabled }
                                      : item
                                  ),
                                  r.enabled ? '配置已停用' : '配置已启用'
                                )
                              }
                            >
                              {r.enabled ? '停用' : '启用'}
                            </button>
                            <button
                              className="danger"
                              onClick={() => setPending(r)}
                            >
                              删除
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && (
              <div className="config-empty">
                <h3>暂无匹配的教材配置</h3>
                <p>
                  {query
                    ? '请调整名称或编号，或清除筛选。'
                    : isSchool
                    ? '学校及所在区域均未配置时，可新增学校教材配置。'
                    : '可新增配置或导入教材配置表。'}
                </p>
                <MetisButton
                  onClick={() => {
                    setQuery('')
                    setFilterTarget('')
                    setSubject('')
                    setGrade('')
                    setTerm('')
                    setApplied({
                      ...applied,
                      query: '',
                      filterTarget: '',
                      subject: '',
                      grade: '',
                      term: '',
                    })
                  }}
                >
                  清除筛选
                </MetisButton>
              </div>
            )}
          </div>
        </section>
      </main>
      {editor && (
        <ConfigEditor
          scope={scope}
          current={editor.record}
          target={isSchool ? schoolId : filterTarget}
          stage={stage}
          onClose={() => setEditor(null)}
          onSave={(r) => save([r])}
        />
      )}
      {importing &&
        (isSchool ? (
          <SchoolConfigImport
            schoolId={schoolId!}
            stage={stage}
            onClose={() => setImporting(false)}
            onSave={save}
          />
        ) : (
          <ConfigImport
            scope={scope}
            onClose={() => setImporting(false)}
            onSave={save}
          />
        ))}
      {pending && (
        <MetisDialog
          open
          title="删除教材配置"
          width={440}
          okText="确认删除"
          cancelText="取消"
          okButtonProps={{ danger: true }}
          onCancel={() => setPending(null)}
          onOk={remove}
        >
          <p>
            确认删除{nameOf(pending.targetId)}的{pending.stage}
            {pending.subject}配置？
            {isSchool ? '删除后该范围将读取所在区域的有效配置。' : ''}
          </p>
        </MetisDialog>
      )}
    </>
  )
}
