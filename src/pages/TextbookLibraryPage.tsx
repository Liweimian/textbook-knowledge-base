import {useState} from 'react'
import {MetisSelect} from '@yuanfudao/metis-web-component/dist/MetisSelect'
import {MetisInput} from '@yuanfudao/metis-web-component/dist/MetisInput'
import {MetisButton} from '@yuanfudao/metis-web-component/dist/MetisButton'
import {EditionYearPicker} from '../components/EditionYearPicker'
import {loadCatalog,bookTitle,editionTitle} from '../services/catalog'
import {stages,subjectsByStage,type Stage} from '../types'
import {grades} from '../features/textbook-config/model'
import './textbook-config.css'
const options=(values:readonly string[])=>values.map(value=>({label:value,value}))
export function TextbookLibraryPage(){
 const [result]=useState(()=>{try{return {data:loadCatalog()}}catch(e){return {error:e instanceof Error?e.message:'读取失败'}}})
 const [stage,setStage]=useState<Stage>('高中');const [subject,setSubject]=useState('');const [grade,setGrade]=useState('');const [version,setVersion]=useState('');const [year,setYear]=useState('');const [keyword,setKeyword]=useState('');
 const [applied,setApplied]=useState({stage,subject,grade,version,year,keyword})
 const data=result.data;const editions=data?.editions.filter(e=>e.stage===stage&&(!subject||e.subject===subject))??[]
 const rows=data?.books.filter(b=>{const edition=data.editions.find(e=>e.id===b.editionId)!;return b.stage===applied.stage&&(!applied.subject||b.subject===applied.subject)&&(!applied.grade||b.grade===applied.grade)&&(!applied.version||edition.name===applied.version)&&(!applied.year||String(edition.year)===applied.year)&&(!applied.keyword||(editionTitle(edition)+bookTitle(b)+b.id).includes(applied.keyword))})??[]
 function reset(){setSubject('');setGrade('');setVersion('');setYear('');setKeyword('');setApplied({stage,subject:'',grade:'',version:'',year:'',keyword:''})}
 return <><header className="global-header"><div className="global-inner"><div className="brand"><b>飞象内容平台</b></div></div></header><main className="config-page"><div className="page-heading"><div><nav className="breadcrumb"><a href="#/">首页</a><span>/</span><span>教材库</span></nav><div className="title-line"><h1>教材库</h1></div></div></div><section className="config-filters panel"><div className="config-filter-row">
 <div><label>学段</label><MetisSelect aria-label="教材库学段" value={stage} options={options(stages)} onChange={(s:Stage)=>{setStage(s);setSubject('');setGrade('');setVersion('')}}/></div>
 <div><label>学科</label><MetisSelect aria-label="教材库学科" value={subject} options={[{label:'全部学科',value:''},...options(subjectsByStage[stage])]} onChange={s=>{setSubject(s);setVersion('')}}/></div>
 <div><label>年级</label><MetisSelect aria-label="教材库年级" value={grade} disabled={stage==='高中'} options={[{label:'全部年级',value:''},...options(grades[stage])]} onChange={setGrade}/></div>
 <div><label>教材版本</label><MetisSelect aria-label="教材库版本" value={version} options={[{label:'全部版本',value:''},...options([...new Set(editions.map(e=>e.name))])]} onChange={setVersion}/></div>
 <div><label>版次</label><EditionYearPicker label="教材库版次" value={year} onChange={setYear}/></div>
 <div><label>教材名称 / ID</label><MetisInput aria-label="搜索教材库" value={keyword} allowClear onChange={e=>setKeyword(e.target.value)}/></div><MetisButton type="primary" onClick={()=>setApplied({stage,subject,grade,version,year,keyword})}>搜索</MetisButton><MetisButton onClick={reset}>重置</MetisButton>
 </div></section><section className="config-results panel"><div className="config-result-bar"><div className="config-view"><h2>教材列表</h2><span>{rows.length} 条</span></div></div>{result.error&&<p role="alert" className="config-error">{result.error}</p>}<div className="config-table-wrap"><table className="config-table"><thead><tr>{['教材ID','学段','学科','年级','教材版本','版次','册数','教材名称','状态'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map(b=>{const e=data!.editions.find(e=>e.id===b.editionId)!;return <tr key={b.id}><td>{b.id}</td><td>{b.stage}</td><td>{b.subject}</td><td>{b.grade??''}</td><td>{e.name}</td><td>{e.year}</td><td>{bookTitle(b)}</td><td>{editionTitle(e)} {bookTitle(b)}</td><td>{b.status}</td></tr>})}</tbody></table>{!rows.length&&<div className="config-empty">暂无匹配教材</div>}</div></section></main></>
}
