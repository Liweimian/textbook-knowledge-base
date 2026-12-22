import {loadCatalog,bookTitle,editionTitle} from '../../services/catalog'
import type {ConfigRecord} from './model'
export function textbookChoices(record:ConfigRecord){
 const catalog=loadCatalog()
 const choices=catalog.books.filter(b=>b.stage===record.stage&&b.subject===record.subject&&b.grade===record.grade&&(record.term==='全年'||b.term===(record.term==='上学期'?'上册':'下册'))).map(b=>{
  const edition=catalog.editions.find(e=>e.id===b.editionId)!
  return {id:b.id,name:editionTitle(edition)+' '+bookTitle(b),version:edition.name,edition:String(edition.year)}
 })
 if(record.textbookName&&!choices.some(c=>c.name===record.textbookName))choices.push({id:record.textbookName,name:record.textbookName,version:record.version,edition:record.edition})
 const examples=[{grade:'一年级',edition:'2024',id:'1001137'},{grade:'二年级',edition:'2021',id:'1000436'}]
 if(record.stage==='小学'&&record.subject==='语文'&&record.term==='下学期')for(const e of examples.filter(e=>e.grade===record.grade)){
 const name=`统编版(${e.edition}) ${e.grade}下册(${e.id})`
 if(!choices.some(c=>c.name===name))choices.push({id:e.id,name,version:'统编版',edition:e.edition})
 }
 return choices
}
