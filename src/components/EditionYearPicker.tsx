import dayjs from 'dayjs'
import {MetisDatePicker} from '@yuanfudao/metis-web-component/dist/MetisDatepicker'

export function EditionYearPicker({value,onChange,id,label,disabled=false}:{value:string;onChange:(year:string)=>void;id?:string;label?:string;disabled?:boolean}){
 return <MetisDatePicker id={id} aria-label={label??'版次'} picker="year" format="YYYY" placeholder="请选择年份" inputReadOnly value={value?dayjs(value+'-01-01'):null} onChange={date=>onChange(date?date.format('YYYY'):'')} disabled={disabled} style={{width:'100%'}}/>
}
export const textbookVersions=['统编版','人教版','人教A版','人教B版','科教版','教科版','北师大版','苏教版','青岛版','冀教版','西师大版','沪教版']
