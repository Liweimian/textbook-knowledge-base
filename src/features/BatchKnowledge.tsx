import {useState} from 'react'
import { MetisDialog } from '@yuanfudao/metis-web-component/dist/MetisDialog'
import { MetisSelect } from '@yuanfudao/metis-web-component/dist/MetisSelect'
import { bookTitle,editionTitle,knowledgePool,setNodeKnowledge } from '../services/catalog'
import { type Book,type CatalogData } from '../types'
import { chapterLabel } from '../components/BookNavigator'

export function BatchKnowledge({data,books,initialBook,onClose,onSave}:{data:CatalogData;books:Book[];initialBook?:string;onClose:()=>void;onSave:(data:CatalogData,message:string)=>boolean}){
  const [bookId,setBookId]=useState(initialBook??books[0]?.id)
  const book=books.find(b=>b.id===bookId)
  const [nodes,setNodes]=useState<string[]>([])
  const [points,setPoints]=useState<string[]>([])
  const [error,setError]=useState('')
  const pool=book?knowledgePool(book.stage,book.subject):[]
  const choices=book?.chapters.flatMap((c,ci)=>[
    {id:c.id,chapterId:c.id,sectionId:undefined,label:chapterLabel(ci)+' '+c.title,node:c},
    ...c.sections.map((s,si)=>({id:s.id,chapterId:c.id,sectionId:s.id,label:`${ci+1}.${si+1} ${s.title}`,node:s}))])??[]
  function apply(){
    if(!book||!points.length||!nodes.length){setError('请选择至少一个章节和一个知识点。');return}
    let next=data
    for(const row of choices.filter(node=>nodes.includes(node.id))){
      const unique=new Map((row.node.links?.知识点??[]).map(point=>[point.id,point]))
      for(const kp of pool.filter(point=>points.includes(point.id)))unique.set(kp.id,kp)
      next=setNodeKnowledge(next,book.id,row.chapterId,row.sectionId,[...unique.values()])
    }
    if(onSave(next,`已更新 ${nodes.length} 个章节的知识点关联`))onClose()
  }
  return <MetisDialog title="批量关联知识点" open width={580} okText="确认关联" cancelText="取消" onOk={apply} onCancel={onClose} maskClosable={false}>
    <div className="bulk-form"><p>将所选知识点添加到同一分册的多个章节，已有的关联会保留。</p>
      <label htmlFor="bulk-book">教材分册</label><MetisSelect id="bulk-book" value={bookId} options={books.map(b=>({value:b.id,label:editionTitle(data.editions.find(e=>e.id===b.editionId)!)+ ' '+bookTitle(b)}))} onChange={v=>{setBookId(v);setNodes([]);setPoints([]);setError('')}}/>
      <label htmlFor="bulk-nodes">目标章节</label><MetisSelect id="bulk-nodes" mode="multiple" placeholder="选择章或节，可多选" value={nodes} showSearch optionFilterProp="label" options={choices.map(node=>({label:node.label,value:node.id}))} onChange={setNodes}/>
      <label htmlFor="bulk-points">知识点</label><MetisSelect id="bulk-points" mode="multiple" placeholder="选择知识点，可多选" value={points} showSearch optionFilterProp="label" options={pool.map(p=>({label:p.name,value:p.id}))} onChange={setPoints}/>
      {error&&<p className="form-alert" role="alert">{error}</p>}
    </div>
  </MetisDialog>
}
