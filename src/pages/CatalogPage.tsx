import { useEffect, useState } from 'react'
import { AlertCircle, BookCopy, BookOpen, Check, ChevronRight, CircleHelp, GraduationCap, Layers3, LibraryBig, Link2, Monitor, SlidersHorizontal, X } from 'lucide-react'
import { MetisSelect } from '@yuanfudao/metis-web-component/dist/MetisSelect'
import { MetisDialog } from '@yuanfudao/metis-web-component/dist/MetisDialog'
import { MetisButton } from '@yuanfudao/metis-web-component/dist/MetisButton'
import { BookNavigator,type TreeSelection } from '../components/BookNavigator'
import { BookSummary } from '../components/BookSummary'
import { CatalogDialogs, type EditorSelection, type EditorTarget } from '../features/CatalogDialogs'
import { ChapterOutline } from '../features/ChapterOutline'
import { BookOrdering, orderedBooks } from '../features/BookOrdering'
import { BatchKnowledge } from '../features/BatchKnowledge'
import { NodeDetail } from '../features/NodeDetail'
import { bookTitle, editionTitle, loadCatalog, saveCatalog } from '../services/catalog'
import { bookStatuses, courseTypes, type Book, type CatalogData, type Stage } from '../types'

const normalize=(name:string)=>name.toLowerCase().replace(/[\s()（）]/g,'')
const today=()=>new Date().toLocaleDateString('sv-SE')
interface Notice{message:string;error?:boolean}
interface PendingAction{title:string;text:string;confirm:string;run:()=>boolean;danger?:boolean}

function Header({onHelp}:{onHelp:()=>void}){
  return <header className="global-header"><div className="global-inner"><div className="brand"><b>飞象内容平台</b><span className="env-chip">线上</span></div><nav className="original-nav">{['内容库','内容生产','任务管理','培训考试','薪资管理','用户管理','飞象星球','工具箱','资源库管理'].map(name=><span key={name}>{name}</span>)}</nav></div></header>
}
function Help({onClose}:{onClose:()=>void}){
  return <MetisDialog open title="教材目录使用说明" cancelText="关闭" showOk={false} onCancel={onClose} width={500}>
    <div className="help-content"><h3><GraduationCap size={18}/>按学段建册</h3><p>小学、初中选择年级与上下册。高中选择课程类型和册名，也可以填写旧版教材的「1-1」等编号。「详细信息」可通过 Excel 模板导入章、节。</p>
      <h3><LibraryBig size={18}/>维护目录</h3><p>在左侧选择教材可维护全册目录，选择章、节可查看基本信息及关联资源。版本内的必修教材按册序展示，选择性必修与选修可以调整展示顺序。</p>
      <h3><Layers3 size={18}/>目录与进度</h3><p>教材目录描述章节和知识点的对应关系。判断教学进度还需要学校、班级的实际教学记录。本地原型使用示例数据，编辑保存在当前浏览器。</p>
    </div></MetisDialog>
}
const initialBook='hs-math-a-2015-req-1'
function initialSelection(data:CatalogData):TreeSelection{
  const book=data.books.find(b=>b.id===initialBook)??data.books.find(b=>b.stage==='高中'&&b.subject==='数学')
  return {bookId:book?.id??'',chapterId:book?.chapters[0]?.id,sectionId:book?.chapters[0]?.sections[0]?.id}
}

function CatalogWorkspace({initial}:{initial:CatalogData}){
  const [data,setData]=useState(initial)
  const [stage,setStage]=useState<Stage>('高中')
  const [subject,setSubject]=useState('数学')
  const [editionFilter,setEditionFilter]=useState('')
  const [category,setCategory]=useState('')
  const [status,setStatus]=useState('')
  const [keyword,setKeyword]=useState('')
  const [selected,setSelected]=useState(()=>initialSelection(initial))
  const [expanded,setExpanded]=useState<Set<string>>(()=>new Set([selected.bookId,selected.chapterId??'']))
  const [editor,setEditor]=useState<EditorTarget|null>(null)
  const [sortId,setSortId]=useState('')
  const [chooseSort,setChooseSort]=useState(false)
  const [batch,setBatch]=useState(false)
  const [notice,setNotice]=useState<Notice|null>(null)
  const [confirm,setConfirm]=useState<PendingAction|null>(null)
  const [help,setHelp]=useState(false)
  useEffect(()=>{if(!notice||notice.error)return;const timer=setTimeout(()=>setNotice(null),3000);return()=>clearTimeout(timer)},[notice])
  const editions=data.editions.filter(e=>e.stage===stage&&e.subject===subject)
  const books=data.books.filter(b=>b.stage===stage&&b.subject===subject)
  const categories=stage==='高中'?courseTypes:stage==='小学'?['一年级','二年级','三年级','四年级','五年级','六年级']:['七年级','八年级','九年级']
  const term=normalize(keyword)
  const filtered=Boolean(editionFilter||term||category||status)
  function matches(b:Book,version:string){
    if(status&&status!==b.status)return false
    if(category&&category!==(b.courseType??b.grade))return false
    return !term||normalize(version+bookTitle(b)).includes(term)||b.chapters.some(c=>normalize(c.title).includes(term)||c.sections.some(s=>normalize(s.title).includes(term)))
  }
  const groups=editions.filter(e=>!editionFilter||e.id===editionFilter).map(edition=>{
    const version=editionTitle(edition)
    const allBooks=books.filter(b=>b.editionId===edition.id)
    const results=orderedBooks(allBooks.filter(b=>matches(b,version)))
    return {edition,books:results,emptyEdition:!allBooks.length&&!status&&!category&&normalize(version).includes(term)}
  }).filter(g=>g.books.length||g.emptyEdition)
  const visibleBooks=groups.flatMap(g=>g.books)
  const active=visibleBooks.find(b=>b.id===selected.bookId)??visibleBooks[0]
  const activeEdition=editions.find(e=>e.id===active?.editionId)
  const chapter=active?.id===selected.bookId?active.chapters.find(c=>c.id===selected.chapterId):undefined
  const section=chapter?.sections.find(s=>s.id===selected.sectionId)
  const activeLocation=active?{bookId:active.id,chapterId:chapter?.id,sectionId:section?.id}:undefined
  const sortEdition=editions.find(e=>e.id===sortId)
  const sortEditions=editions.filter(e=>books.some(b=>b.editionId===e.id))
  function resetFilters(){setEditionFilter('');setCategory('');setStatus('');setKeyword('')}
  function contextChanged(s:Stage,sub:string){if(s===stage&&sub===subject)return;setStage(s);setSubject(sub);setSelected({bookId:''});setExpanded(new Set());resetFilters()}
  function selectNode(location:TreeSelection){setSelected(location);setExpanded(prev=>new Set([...prev,location.bookId,...(location.chapterId?[location.chapterId]:[])]))}
  function search(v:string){setKeyword(v);const text=normalize(v);if(!text)return
    const open=new Set<string>();let first:TreeSelection|undefined
    for(const b of books){if((editionFilter&&b.editionId!==editionFilter)||(status&&b.status!==status)||(category&&(b.courseType??b.grade)!==category))continue
      for(const c of b.chapters){const s=c.sections.find(s=>normalize(s.title).includes(text));if(s||normalize(c.title).includes(text)){open.add(b.id);open.add(c.id);first??={bookId:b.id,chapterId:c.id,sectionId:s?.id}}}
    }
    if(first){setExpanded(open);setSelected(first)}
  }
  function toggleAll(){const ids=visibleBooks.flatMap(b=>[b.id,...b.chapters.filter(c=>c.sections.length).map(c=>c.id)]);setExpanded(prev=>ids.every(id=>prev.has(id))?new Set():new Set(ids))}
  function persist(next:CatalogData,message:string){try{saveCatalog(next);setData(next);setNotice({message});return true}catch(err){setNotice({message:err instanceof Error?err.message:'保存失败，请重试。',error:true});return false}}
  function editSaved(next:CatalogData,sel:EditorSelection){
    if(!persist(next,editor?.kind==='book'?'教材已保存':editor?.kind==='edition'?'教材版本已保存':'章节已保存'))return
    setEditor(null);resetFilters();const dest=next.books.find(b=>b.id===sel.bookId)
    if(dest){setStage(dest.stage);setSubject(dest.subject);const sectionId=sel.sectionId;selectNode({bookId:dest.id,chapterId:sel.chapterId,sectionId})}
    else setEditionFilter(sel.editionId)
  }
  function updateBook(next:Book,message:string){return persist({...data,books:data.books.map(b=>b.id===next.id?{...next,updatedAt:today()}:b)},message)}
  function updateNode(next:CatalogData,location:TreeSelection,message:string){if(!persist(next,message))return false;resetFilters();selectNode(location);return true}
  function requestStatus(b:Book){const publish=b.status==='草稿';setConfirm({title:publish?'上线教材':'转为草稿',text:`将「${bookTitle(b)}」${publish?'标记为上线':'调整为草稿'}？`,confirm:publish?'确认上线':'转为草稿',run:()=>updateBook({...b,status:publish?'上线':'草稿'},'教材状态已更新')})}
  function requestDelete(b:Book){setConfirm({title:'删除教材',text:`删除「${bookTitle(b)}」及其全部 ${b.chapters.length} 章和关联记录？删除后无法恢复。`,confirm:'删除教材',danger:true,run:()=>persist({...data,books:data.books.filter(item=>item.id!==b.id)},'教材已删除')})}
  function saveOrder(ids:string[]){if(!sortEdition)return;const lookup=new Map(books.map(b=>[b.id,b]));let index=0;const next=data.books.map(b=>b.editionId===sortEdition.id?lookup.get(ids[index++])!:b);if(persist({...data,books:next},'分册顺序已保存'))setSortId('')}
  return <><Header onHelp={()=>setHelp(true)}/><main className="frame">
    <div className="page-heading"><div><nav className="breadcrumb" aria-label="当前位置"><a href="#/">首页</a><ChevronRight size={12}/><span>标签管理</span><ChevronRight size={12}/><strong>教材目录</strong></nav><div className="title-line"><h1>教材目录</h1></div></div><MetisButton type="bordered" className="batch-open" icon={<Link2 size={15}/>} disabled={!books.some(b=>b.chapters.length)} onClick={()=>setBatch(true)}>批量关联知识点</MetisButton></div>
    <div className="catalog-layout"><div className="navigator-column"><BookNavigator stage={stage} subject={subject} selectedEdition={editionFilter} editions={editions} category={category} categories={categories} groups={groups} selected={activeLocation} expanded={expanded} search={keyword} filtered={filtered} onContext={contextChanged} onEdition={setEditionFilter} onCategory={setCategory} onSearch={search} onSelect={selectNode} onToggle={id=>setExpanded(prev=>{const next=new Set(prev);if(next.has(id))next.delete(id);else next.add(id);return next})} onExpandAll={toggleAll} onEdit={setEditor} onReset={resetFilters} onSort={()=>{if(editionFilter||sortEditions.length===1)setSortId(editionFilter||sortEditions[0].id);else setChooseSort(true)}} sortDisabled={stage!=='高中'||!sortEditions.length}/><div className="navigator-footer"><span>教材状态</span><MetisSelect size="small" aria-label="教材状态筛选" value={status} options={[{label:'全部状态',value:''},...bookStatuses.map(value=>({label:value,value}))]} onChange={setStatus}/>{filtered&&<button className="link-button" onClick={resetFilters}>重置筛选</button>}</div></div>
      <div className="details-column">{active&&activeEdition?(chapter?<NodeDetail data={data} book={active} chapterId={chapter.id} sectionId={section?.id} onEdit={setEditor} onSave={updateNode} onBack={()=>selectNode({bookId:active.id})}/>:<>
        <BookSummary book={active} edition={activeEdition} onEdit={()=>setEditor({kind:'book',bookId:active.id})} onStatus={()=>requestStatus(active)} onDelete={()=>requestDelete(active)}/>
        <ChapterOutline key={active.id} book={active} onEdit={setEditor} onChange={updateBook}/>
      </>):<div className="detail-empty panel">{filtered?<SlidersHorizontal size={34}/>:<BookCopy size={34}/>}<h2>{groups.some(g=>g.emptyEdition)?'此版本暂无教材':filtered?'没有匹配的教材':'当前学科暂无教材'}</h2><p>{filtered&&!groups.length?'调整筛选条件，或搜索其他分册和章节。':'创建教材后即可维护章节和关联知识点。'}</p><MetisButton type="bordered" onClick={filtered&&!groups.length?resetFilters:()=>setEditor({kind:'book',editionId:groups[0]?.edition.id})}>{filtered&&!groups.length?'清除筛选':'新建教材'}</MetisButton></div>}</div>
    </div></main>
    <CatalogDialogs target={editor} data={data} stage={stage} subject={subject} onClose={()=>setEditor(null)} onSave={editSaved}/>
    {batch&&<BatchKnowledge data={data} books={books} initialBook={active?.id} onClose={()=>setBatch(false)} onSave={persist}/>}
    {chooseSort&&<MetisDialog open title="选择需要排序的教材版本" width={420} showOk={false} cancelText="取消" onCancel={()=>setChooseSort(false)}><div className="version-choices">{sortEditions.map(e=><button key={e.id} onClick={()=>{setChooseSort(false);setSortId(e.id)}}>{editionTitle(e)}<ChevronRight size={14}/></button>)}</div></MetisDialog>}
    {sortEdition&&<BookOrdering books={orderedBooks(books.filter(b=>b.editionId===sortEdition.id))} editionLabel={editionTitle(sortEdition)} onClose={()=>setSortId('')} onSave={saveOrder}/>}
    {confirm&&<MetisDialog open title={confirm.title} width={440} okText={confirm.confirm} cancelText="取消" okButtonProps={{danger:confirm.danger}} onCancel={()=>setConfirm(null)} onOk={()=>{if(confirm.run())setConfirm(null)}}><p className="confirm-content">{confirm.text}</p></MetisDialog>}
    {help&&<Help onClose={()=>setHelp(false)}/>}
    {notice&&<div className={'notice'+(notice.error?' error':'')} role={notice.error?'alert':'status'}>{notice.error?<AlertCircle size={17}/>:<Check size={17}/>}<span>{notice.message}</span>{notice.error&&<button aria-label="关闭提示" onClick={()=>setNotice(null)}><X size={15}/></button>}</div>}
  </>
}
function readData(){try{return{data:loadCatalog()}}catch(error){return{error:error instanceof Error?error.message:'读取本地数据失败。'}}}
export function CatalogPage(){const[result,setResult]=useState(readData);return result.data?<CatalogWorkspace initial={result.data}/>:<main className="load-error panel"><BookOpen size={32}/><h1>暂时无法读取教材目录</h1><p>{result.error}</p><MetisButton onClick={()=>setResult(readData())}>重新读取</MetisButton></main>}
