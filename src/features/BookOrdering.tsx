import { useState } from 'react'
import { MetisDialog } from '@yuanfudao/metis-web-component/dist/MetisDialog'
import { MetisButton } from '@yuanfudao/metis-web-component/dist/MetisButton'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { bookTitle } from '../services/catalog'
import { courseTypes, type Book } from '../types'
import './ordering.css'

const unknownNumber = Number.MAX_SAFE_INTEGER
const digits = '零一二三四五六七八九'

function ordinal(label: string): number {
  const numeral = label.trim().replace(/^(选择性必修|必修|选修)/, '').normalize('NFKC').replace(/^第/, '').replace(/(年级|册)$/, '')
  if (/^\d+$/.test(numeral)) return Number(numeral)
  if (/^[一二三四五六七八九]$/.test(numeral)) return digits.indexOf(numeral)
  const tens = /^([一二三四五六七八九]?)十([一二三四五六七八九]?)$/.exec(numeral)
  if (tens) {
    const tensDigit = tens[1] ? digits.indexOf(tens[1]) : 1
    const unitsDigit = tens[2] ? digits.indexOf(tens[2]) : 0
    return tensDigit * 10 + unitsDigit
  }
  return unknownNumber
}

/** 仅用于同一版本的分册，保留同类别选修分册的维护顺序。 */
export function orderedBooks(books: Book[]): Book[] {
  if (books[0]?.stage !== '高中') {
    return [...books].sort((a, b) =>
      ordinal(a.grade ?? '') - ordinal(b.grade ?? '') || Number(a.term === '下册') - Number(b.term === '下册'),
    )
  }
  return courseTypes.flatMap(type => {
    const group = books.filter(book => book.courseType === type)
    return type === '必修' ? group.sort((a, b) => ordinal(a.volume) - ordinal(b.volume)) : group
  })
}

interface OrderingProps {
  books: Book[]
  editionLabel: string
  onClose: () => void
  onSave: (orderedIds: string[]) => void
}

export function BookOrdering({ books, editionLabel, onClose, onSave }: OrderingProps) {
  const [items, setItems] = useState(() => orderedBooks(books))
  const changed = items.some((item, index) => item.id !== books[index]?.id)

  function move(id: string, step: number) {
    setItems(previous => {
      const index = previous.findIndex(book => book.id === id)
      const source = previous[index]
      const target = previous[index + step]
      if (!source || !target || source.courseType === '必修' || source.courseType !== target.courseType) {
        return previous
      }
      const next = [...previous]
      next[index] = target
      next[index + step] = source
      return next
    })
  }

  return (
    <MetisDialog open title="分册排序" width={470} onCancel={onClose}
      maskClosable={false} okText="保存顺序" cancelText="取消" okButtonProps={{ disabled: !changed }}
      onOk={() => onSave(items.map(book => book.id))}>
      <div className="catalog-order">
        <div className="catalog-order-heading">{editionLabel}</div>
        <p className="catalog-order-caption">必修按册数排列，选修可调整展示顺序。</p>
        <div className="catalog-order-groups">
          {courseTypes.map(type => {
            const group = items.filter(book => book.courseType === type)
            if (!group.length) return null
            return (
              <section className="catalog-order-group" key={type} aria-label={type}>
                <h3>{type}</h3>
                <ol>
                  {group.map((book, index) => (
                    <li key={book.id}>
                      <span className="catalog-order-position" aria-hidden="true">{index + 1}</span>
                      <span className="catalog-order-title">{bookTitle(book)}</span>
                      {type !== '必修' && <div className="catalog-order-actions">
                        <MetisButton type="borderless" size="s" disabled={index === 0}
                          aria-label={`上移${bookTitle(book)}`} title="上移" icon={<ArrowUp size={15} />} onClick={() => move(book.id, -1)} />
                        <MetisButton type="borderless" size="s" disabled={index === group.length - 1}
                          aria-label={`下移${bookTitle(book)}`} title="下移" icon={<ArrowDown size={15} />} onClick={() => move(book.id, 1)} />
                      </div>}
                    </li>
                  ))}
                </ol>
              </section>
            )
          })}
        </div>
      </div>
    </MetisDialog>
  )
}
