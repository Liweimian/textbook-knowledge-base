import { useEffect, useRef, type CSSProperties } from 'react'
import { CalendarDays, ChevronDown, Layers3, LibraryBig, Pencil, Radio, Trash2 } from 'lucide-react'
import { MetisDropdown } from '@yuanfudao/metis-web-component/dist/MetisDropdown'
import { bookTitle, editionTitle } from '../services/catalog'
import type { Book, Edition } from '../types'

// A line drawing of a ruled surface, printed on the prototype's book covers.
function CoverArt() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, 360, 230)
    ctx.strokeStyle = 'rgba(220,241,255,.91)'
    ctx.lineWidth = 1.4
    const point = (u: number, v: number) => [178 + u * 128 + v * 73, 143 + v * 35 - u * 19 - (u * u - v * v) * 62]
    for (let line = 0; line <= 24; line++) {
      const t = -1 + line / 12
      for (const axis of [0, 1]) {
        ctx.beginPath()
        for (let i = 0; i <= 64; i++) {
          const s = -1 + i / 32
          const [x, y] = axis ? point(t, s) : point(s, t)
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
    }
  }, [])
  return <canvas ref={ref} width={360} height={230} />
}

const coverColors: Record<string, [string, string]> = {
  数学: ['#3368e9', '#1643a1'], 物理: ['#1185b7', '#16477b'], 化学: ['#228e86', '#155563'],
  英语: ['#8473cc', '#4b498d'], 语文: ['#c06f50', '#8c4542'],
}

function BookArt({ book, edition }: { book: Book; edition: Edition }) {
  const [high, low] = coverColors[book.subject] || ['#637fbc', '#324e77']
  return <div className="cover-scene" aria-hidden="true" style={{ '--book-high': high, '--book-low': low } as CSSProperties}>
    <div className="drawing-grid" />
    <div className="book-object"><div className="book-front">
      <div className="book-imprint">{edition.name} · {edition.year}</div>
      <b>{book.subject}</b><span>{bookTitle(book)}</span><CoverArt />
    </div></div>
  </div>
}

export function BookSummary({ book, edition, onEdit, onStatus, onDelete }: {
  book: Book; edition: Edition; onEdit: () => void; onStatus: () => void; onDelete: () => void
}) {
  const title = bookTitle(book)
  const menu = [
    { key: 'edit', label: '编辑分册', icon: <Pencil size={15} /> },
    { key: 'status', label: book.status === '草稿' ? '上线分册' : '转为草稿', icon: <Radio size={15} /> },
    { key: 'delete', label: '删除分册', danger: true, icon: <Trash2 size={15} /> },
  ]
  return <section className="summary" aria-label="所选分册">
    
    <div className="summary-body">
      <div className="summary-path"><LibraryBig size={14} />{book.stage}<i />{book.subject}<i />{editionTitle(edition)}</div>
      <div className="book-heading"><h2>{title}</h2><span className={'book-badge ' + (book.status === '上线' ? 'online' : '')}><i />{book.status === '上线' ? '已上线' : '草稿'}</span></div>
      <div className="summary-meta"><span><Layers3 size={14} />{book.chapters.length} 章<span className="small-divider">/</span>{book.chapters.reduce((n,c)=>n+c.sections.length,0)} 节</span><span><CalendarDays size={14} />更新于 {book.updatedAt}</span></div>
      <MetisDropdown menu={{items:menu,onClick:({key})=>{ if (key === 'edit') onEdit(); if (key === 'status') onStatus(); if (key === 'delete') onDelete() }}} trigger={['click']}>
        <button className="manage-book"><Pencil size={13}/>管理分册<ChevronDown size={13}/></button>
      </MetisDropdown>
    </div>
  </section>
}
