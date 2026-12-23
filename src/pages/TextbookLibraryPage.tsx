import { MetisButton } from '@yuanfudao/metis-web-component/dist/MetisButton'
import { MetisDialog } from '@yuanfudao/metis-web-component/dist/MetisDialog'
import { MetisInput } from '@yuanfudao/metis-web-component/dist/MetisInput'
import { MetisSelect } from '@yuanfudao/metis-web-component/dist/MetisSelect'
import { MetisSwitch } from '@yuanfudao/metis-web-component/dist/MetisSwitch'
import { BookOpen } from 'lucide-react'
import { useState } from 'react'
import { EditionYearPicker } from '../components/EditionYearPicker'
import { grades } from '../features/textbook-config/model'
import { bookTitle, editionTitle, loadCatalog } from '../services/catalog'
import { stages, subjectsByStage, type Stage } from '../types'
import './textbook-config.css'
interface LibraryRow {
  id: string
  stage: Stage
  subject: string
  grade: string
  version: string
  year: string
  volume: string
  name: string
  source: string
  status: string
}
const options = (values: readonly string[]) =>
  values.map((value) => ({ label: value, value }))
function readLibrary() {
  try {
    const data = loadCatalog()
    const idStorageKey='textbook-library.numeric-ids.v1'
    const savedIds=localStorage.getItem(idStorageKey)
    const numericIds:Record<string,string>=savedIds?JSON.parse(savedIds):{}
    if(Object.values(numericIds).some(id=>typeof id!=='string'||!/^\d+$/.test(id)))throw Error('教材ID数据格式有误。')
    const taken=new Set(['1','2',...Object.values(numericIds)])
    let nextId=1000000
    for(const book of data.books){
      if(numericIds[book.id])continue
      while(taken.has(String(nextId)))nextId++
      numericIds[book.id]=String(nextId)
      taken.add(String(nextId))
    }
    localStorage.setItem(idStorageKey,JSON.stringify(numericIds))
    const books: LibraryRow[] = data.books.map((b) => {
      const e = data.editions.find((e) => e.id === b.editionId)!
      return {
        id: numericIds[b.id],
        stage: b.stage,
        subject: b.subject,
        grade: b.grade ?? '',
        version: e.name,
        year: String(e.year),
        volume: bookTitle(b),
        name: editionTitle(e) + ' ' + bookTitle(b),
        source: '示例数据',
        status: b.status === '上线' ? '已上线' : '已下线',
      }
    })
    const screenshotBooks: LibraryRow[] = ['上册', '下册'].map((volume, i) => ({
      id: String(i + 1),
      stage: '小学',
      subject: '道德与法治',
      grade: '一年级',
      version: '统编版',
      year: '2024',
      volume,
      name:
        '（根据2022年版课程标准修订）义务教育教科书·道德与法治 一年级' + volume,
      source: 'smartedu',
      status: '已上线',
    }))
    return { books: [...screenshotBooks, ...books] }
  } catch (e) {
    return {
      books: [] as LibraryRow[],
      error: e instanceof Error ? e.message : '读取失败',
    }
  }
}
const associationStorageKey='textbook-library.associations.v1'
function associationName(book:LibraryRow){
 const volume=book.stage==='高中'||book.volume.startsWith(book.grade)?book.volume:book.grade+book.volume
 return `${book.version} ${book.year} ${volume}`
}
function readAssociations(){
 try{const raw=localStorage.getItem(associationStorageKey);const data:unknown=raw?JSON.parse(raw):{};if(!data||typeof data!=='object'||Array.isArray(data)||Object.values(data).some(value=>typeof value!=='string'))throw Error('关联教材数据格式有误。');return {data:data as Record<string,string>,error:''}}catch(e){return {data:{} as Record<string,string>,error:e instanceof Error?e.message:'读取关联失败'}}
}
export function TextbookLibraryPage() {
  const [result] = useState(readLibrary)
  const [stage, setStage] = useState<Stage>('小学')
  const [subject, setSubject] = useState('')
  const [grade, setGrade] = useState('')
  const [version, setVersion] = useState('')
  const [year, setYear] = useState('')
  const [keyword, setKeyword] = useState('')
  const [volume, setVolume] = useState('')
  const [source, setSource] = useState('')
  const [offline, setOffline] = useState(true)
  const [association,setAssociation]=useState('')
  const [associationResult]=useState(readAssociations)
  const [links,setLinks]=useState(associationResult.data)
  const [linkMessage,setLinkMessage]=useState(associationResult.error)
  const [detail, setDetail] = useState<LibraryRow>()
  const [applied, setApplied] = useState({
    stage,
    subject,
    grade,
    version,
    year,
    keyword,
    volume,
    source,
    offline,
    association,
  })
  const candidates = result.books.filter(
    (b) => b.stage === stage && (!subject || b.subject === subject)
  )
  const associationOptions=(books:LibraryRow[])=>options([...new Set(books.map(associationName))])
  const linkedName=(book:LibraryRow)=>links[book.id]??associationName(book)
  function saveAssociation(book:LibraryRow,name:string){
    try{const next={...links,[book.id]:name};localStorage.setItem(associationStorageKey,JSON.stringify(next));setLinks(next);setLinkMessage('关联已保存')}catch(e){setLinkMessage(e instanceof Error?e.message:'关联保存失败')}
  }
  const rows = result.books.filter(
    (b) =>
      b.stage === applied.stage &&
      (!applied.subject || b.subject === applied.subject) &&
      (!applied.grade || b.grade === applied.grade) &&
      (!applied.version || b.version === applied.version) &&
      (!applied.year || b.year === applied.year) &&
      (!applied.keyword ||
        (b.name + b.id + b.version).includes(applied.keyword)) &&
      (!applied.volume || b.volume === applied.volume) &&
      (!applied.source || b.source.includes(applied.source)) &&
      (applied.offline || b.status === '已上线') &&
      (!applied.association || linkedName(b)===applied.association)
  )
  function reset() {
    setSubject('')
    setGrade('')
    setVersion('')
    setYear('')
    setKeyword('')
    setVolume('')
    setSource('')
    setOffline(true)
    setAssociation('')
    setApplied({
      stage,
      subject: '',
      grade: '',
      version: '',
      year: '',
      keyword: '',
      volume: '',
      source: '',
      offline: true,
      association:'',
    })
  }
  return (
    <>
      <header className="global-header">
        <div className="global-inner">
          <div className="brand">
            <b>飞象内容平台</b>
          </div>
          <nav className="original-nav">
            {[
              '内容库',
              '内容生产',
              '任务管理',
              '培训考试',
              '薪资管理',
              '用户管理',
              '飞象星球',
              '工具箱',
              '资源库管理',
            ].map((label) => (
              <span key={label}>{label}</span>
            ))}
          </nav>
        </div>
      </header>
      <main className="config-page">
        <div className="page-heading">
          <div>
            <nav className="breadcrumb">
              <a href="#/">首页</a>
              <span>/</span>
              <span>教材库</span>
            </nav>
            <div className="title-line">
              <h1>教材库</h1>
            </div>
          </div>
        </div>
        <section className="config-filters panel">
          <div className="config-filter-row">
            <div>
              <label>阶段</label>
              <MetisSelect
                aria-label="教材库学段"
                value={stage}
                options={options(stages)}
                onChange={(s: Stage) => {
                  setStage(s)
                  setSubject('')
                  setGrade('')
                  setVersion('')
                  setVolume('')
                  setAssociation('')
                }}
              />
            </div>
            <div>
              <label>学科</label>
              <MetisSelect
                aria-label="教材库学科"
                value={subject}
                options={[
                  { label: '全部学科', value: '' },
                  ...options(subjectsByStage[stage]),
                ]}
                onChange={(s) => {
                  setSubject(s)
                  setVersion('')
                  setVolume('')
                  setAssociation('')
                }}
              />
            </div>
            <div>
              <label>年级</label>
              <MetisSelect
                aria-label="教材库年级"
                value={grade}
                disabled={stage === '高中'}
                options={[
                  { label: '全部年级', value: '' },
                  ...options(grades[stage]),
                ]}
                onChange={setGrade}
              />
            </div>
            <div>
              <label>教材版本</label>
              <MetisSelect
                aria-label="教材库版本"
                value={version}
                options={[
                  { label: '全部版本', value: '' },
                  ...options([...new Set(candidates.map((e) => e.version))]),
                ]}
                onChange={(v) => {
                  setVersion(v)
                  setVolume('')
                  setAssociation('')
                }}
              />
            </div>
            <div>
              <label>版次</label>
              <EditionYearPicker
                label="教材库版次"
                value={year}
                onChange={setYear}
              />
            </div>
            <div>
              <label>关键词</label>
              <MetisInput
                aria-label="搜索教材库"
                placeholder="教材名 / 版本等关键词"
                value={keyword}
                allowClear
                onChange={(e) => setKeyword(e.target.value)}
              />
            </div>
            <div>
              <label>册次</label>
              <MetisSelect
                aria-label="教材库册次"
                value={volume}
                options={[
                  { label: '全部册次', value: '' },
                  ...options([
                    ...new Set(
                      candidates
                        .filter((b) => !version || b.version === version)
                        .map((b) => b.volume)
                    ),
                  ]),
                ]}
                onChange={setVolume}
              />
            </div>
            <div>
              <label>来源</label>
              <MetisInput
                aria-label="教材库来源"
                placeholder="如 smartedu，留空不过滤"
                value={source}
                allowClear
                onChange={(e) => setSource(e.target.value)}
              />
            </div>
            <div><label>关联教材名称</label><MetisSelect aria-label="关联教材名称筛选" showSearch optionFilterProp="label" value={association} options={[{label:'全部关联教材',value:''},...options([...new Set([...candidates.map(associationName),...candidates.map(linkedName)])])]} onChange={setAssociation}/></div>
            <div className="library-offline-filter">
              <label>含下线</label>
              <MetisSwitch
                style={{width:44, minWidth:44, justifySelf:'start'}}
                aria-label="含下线"
                checked={offline}
                onChange={setOffline}
              />
            </div>
            <MetisButton
              type="primary"
              onClick={() =>
                setApplied({
                  stage,
                  subject,
                  grade,
                  version,
                  year,
                  keyword,
                  volume,
                  source,
                  offline,
                  association,
                })
              }
            >
              搜索
            </MetisButton>
            <MetisButton onClick={reset}>重置</MetisButton>
          </div>
        </section>
        <section className="config-results panel">
          {result.error && (
            <p role="alert" className="config-error">
              {result.error}
            </p>
          )}
          {linkMessage&&<p className="config-feedback" role="status">{linkMessage}</p>}
          <div className="config-table-wrap">
            <table className="config-table library-table">
              <thead>
                <tr>
                  {[
                    '教材ID',
                    '封面',
                    '教材名称',
                    '关联教材名称',
                    '阶段',
                    '学科',
                    '年级',
                    '教材版本',
                    '版次',
                    '册次',
                    '来源',
                    '状态',
                    '操作',
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((b) => (
                  <tr key={b.id}>
                    <td>{b.id}</td>
                    <td>
                      <div className="library-cover" aria-label="封面占位">
                        <BookOpen size={22} />
                        <span>{b.subject}</span>
                      </div>
                    </td>
                    <td>
                      <button
                        className="library-title"
                        title={b.name}
                        onClick={() => setDetail(b)}
                      >
                        {b.name}
                      </button>
                    </td>
                    <td><MetisSelect className="library-association" aria-label={'关联教材 '+b.id} showSearch optionFilterProp="label" value={linkedName(b)} disabled={!!associationResult.error} options={[...associationOptions(result.books.filter(target=>target.stage===b.stage&&target.subject===b.subject)),...(!result.books.some(target=>associationName(target)===linkedName(b))?[{value:linkedName(b),label:linkedName(b)}]:[])]} onChange={name=>saveAssociation(b,name)}/></td>
                    <td>{b.stage}</td>
                    <td>{b.subject}</td>
                    <td>{b.grade}</td>
                    <td>{b.version}</td>
                    <td>{b.year}</td>
                    <td>{b.volume}</td>
                    <td>{b.source}</td>
                    <td>{b.status}</td>
                    <td>
                      <button
                        className="library-detail"
                        onClick={() => setDetail(b)}
                      >
                        查看详情
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <div className="config-empty">暂无匹配教材</div>}
          </div>
        </section>
      </main>
      {detail && (
        <MetisDialog
          open
          title="教材详情"
          width={650}
          showOk={false}
          cancelText="关闭"
          onCancel={() => setDetail(undefined)}
        >
          <dl className="node-facts">
            {Object.entries({
              教材ID: detail.id,
              教材名称: detail.name,
              关联教材名称: linkedName(detail),
              阶段: detail.stage,
              年级: detail.grade,
              学科: detail.subject,
              教材版本: detail.version,
              版次: detail.year,
              册次: detail.volume,
              来源: detail.source,
              状态: detail.status,
            }).map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value || '—'}</dd>
              </div>
            ))}
          </dl>
        </MetisDialog>
      )}
    </>
  )
}
