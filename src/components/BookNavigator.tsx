import { BookOpen, ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, FileText, Folder, FolderOpen, ListOrdered, ListTree, Plus, Search } from 'lucide-react'
import { MetisButton } from '@yuanfudao/metis-web-component/dist/MetisButton'
import { MetisInput } from '@yuanfudao/metis-web-component/dist/MetisInput'
import { MetisCascader } from '@yuanfudao/metis-web-component/dist/MetisCascader'
import { MetisSelect } from '@yuanfudao/metis-web-component/dist/MetisSelect'
import { Book, BookStatus, Edition, Stage, stages, subjectsByStage } from '../types'
import { bookTitle, editionTitle } from '../services/catalog'
import type { EditorTarget } from '../features/CatalogDialogs'

export interface TreeSelection { bookId:string;chapterId?:string;sectionId?:string }
export interface BookGroup {edition:Edition;books:Book[]}
interface Props {
  stage:Stage; subject:string; selectedEdition:string; editions:Edition[]; category:string; categories:readonly string[];
  groups:BookGroup[]; selected?:TreeSelection; expanded:Set<string>; search:string; filtered:boolean;
  onContext:(s:Stage,subject:string)=>void; onEdition:(id:string)=>void; onCategory:(v:string)=>void;
  onSearch:(text:string)=>void; onSelect:(v:TreeSelection)=>void; onToggle:(id:string)=>void; onExpandAll:()=>void;
  onEdit:(target:EditorTarget)=>void; onSort:()=>void; onReset:()=>void; sortDisabled:boolean
}
import { chineseOrdinal } from '../services/ordinal'
export const chapterLabel=(index:number)=>'第'+chineseOrdinal(index+1)+'章'
const opts=(values:readonly string[])=>values.map(value=>({value,label:value}))
export function TreeStatus({status}:{status:BookStatus}){ return <span className={'node-status'+(status==='草稿'?' draft':'')}>{status}</span> }

export function BookNavigator(p:Props){
  const total=p.groups.reduce((n,g)=>n+g.books.length,0)
  const allIds=p.groups.flatMap(g=>g.books.flatMap(b=>[b.id,...b.chapters.filter(c=>c.sections.length).map(c=>c.id)]))
  const all=allIds.length>0&&allIds.every(id=>p.expanded.has(id))
  const toggle=(id:string,name:string,level:number,children:boolean)=>children?<button className="tree-chevron" aria-label={(p.expanded.has(id)?'收起':'展开')+name} aria-expanded={p.expanded.has(id)} onClick={()=>p.onToggle(id)}>{p.expanded.has(id)?<ChevronDown size={14}/>:<ChevronRight size={14}/>}</button>:<span className={'tree-leaf-space level-'+level}/>
  return <aside className="tree-panel panel" aria-label="教材目录树">
    
    <div className="tree-controls"><div className="tree-filters">
      <MetisCascader aria-label="学段学科" allowClear={false} value={[p.stage,p.subject]} options={stages.map(stage=>({label:stage,value:stage,children:opts(subjectsByStage[stage])}))} onChange={v=>{if(v?.length===2)p.onContext(v[0] as Stage,String(v[1]))}}/>
      <MetisSelect aria-label="教材版本筛选" value={p.selectedEdition} options={[{label:'全部版本',value:''},...p.editions.map(e=>({label:editionTitle(e),value:e.id}))]} onChange={p.onEdition}/>
      <MetisSelect aria-label={p.stage==='高中'?'课程类型筛选':'年级筛选'} value={p.category} options={[{label:p.stage==='高中'?'全部类型':'全部年级',value:''},...opts(p.categories)]} onChange={p.onCategory}/>
    </div><MetisInput placeholder="搜索版本、分册或章节" aria-label="搜索目录" value={p.search} allowClear prefix={<Search size={15}/>} onChange={e=>p.onSearch(e.target.value)}/>
    <div className="tree-actions"><button onClick={p.onExpandAll} disabled={!allIds.length}>{all?<ChevronsDownUp size={14}/>:<ChevronsUpDown size={14}/ >}{all?'全部收起':'全部展开'}</button><button onClick={p.onSort} disabled={p.sortDisabled}><ListOrdered size={14}/>排序</button><MetisButton type="primary" size="s" icon={<Plus size={14}/>} onClick={()=>p.onEdit({kind:'book',editionId:p.selectedEdition||p.groups.find(g=>g.books.some(b=>b.id===p.selected?.bookId))?.edition.id})}>新建教材</MetisButton></div></div>
    <div className="catalog-tree">{p.groups.map(g=><div key={g.edition.id}>
      {g.books.map(b=>{const selected=p.selected?.bookId===b.id;const title=editionTitle(g.edition)+' '+bookTitle(b)
        return <div className="tree-book" key={b.id}>
          <div className={'node-row level-0 '+(selected&&!p.selected?.chapterId?'active':'')}>{toggle(b.id,title,0,!!b.chapters.length)}<button className="tree-name" onClick={()=>p.onSelect({bookId:b.id})}><BookOpen size={15}/><span>{title}</span><TreeStatus status={b.status}/></button></div>
          {p.expanded.has(b.id)&&b.chapters.map((c,ci)=>{
            const selectedChapter=selected&&p.selected?.chapterId===c.id
            const FolderIcon=p.expanded.has(c.id)?FolderOpen:Folder
            return <div key={c.id}><div className={'node-row level-1 '+(selectedChapter&&!p.selected?.sectionId?'active':'')}>{toggle(c.id,c.title,1,!!c.sections.length)}<button className="tree-name" onClick={()=>p.onSelect({bookId:b.id,chapterId:c.id})}><FolderIcon size={14}/><span>{chapterLabel(ci)} {c.title}</span><TreeStatus status={c.status??b.status}/></button></div>
              {p.expanded.has(c.id)&&c.sections.map((s,si)=><div key={s.id} className={'node-row level-2 '+(selectedChapter&&p.selected?.sectionId===s.id?'active':'')}><span className="tree-branch"/><button className="tree-name" onClick={()=>p.onSelect({bookId:b.id,chapterId:c.id,sectionId:s.id})}><FileText size={13}/><span>{ci+1}.{si+1} {s.title}</span><TreeStatus status={s.status??b.status}/></button></div>)}
            </div>})}
        </div>})}
      {!g.books.length&&<div className="empty-edition"><span>{editionTitle(g.edition)}</span><button onClick={()=>p.onEdit({kind:'book',editionId:g.edition.id})}>添加首册</button></div>}
    </div>)}{!p.groups.length&&<div className="tree-empty"><Search size={23}/><p>{p.filtered?'没有匹配的目录':'暂无教材'}</p>{p.filtered&&<button className="link-button" onClick={p.onReset}>清除筛选</button>}</div>}</div>
  </aside>
}
