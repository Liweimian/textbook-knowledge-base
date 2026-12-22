import { read, set_cptable, utils, write, type CellObject, type WorkSheet } from 'xlsx'
import type { Chapter } from '../types'
import { createId } from '../services/catalog'

const headers = ['章名称', '节名称']
const rowLimit = 2000

function rowError(row: number, message: string): never {
  throw new Error(`第 ${row} 行：${message}`)
}

function title(cell: CellObject, row: number): string {
  if (cell.f || cell.t === 'e') rowError(row, '请将公式或错误单元格改为文本。')
  return String(cell.v ?? '').trim()
}

function fromFirstSheet(sheet: WorkSheet): Chapter[] {
  // Iterate stored cells, so formatting applied to a whole column doesn't create phantom data rows.
  const rows = new Map<number, Map<number, string>>()
  for (const address of Object.keys(sheet)) {
    if (!/^[A-Z]+\d+$/.test(address)) continue
    const { r, c } = utils.decode_cell(address)
    const value = title(sheet[address], r + 1)
    if (!value) continue
    if (c > 1) rowError(r + 1, '请只保留模板中的「章名称、节名称」两列。')
    const values = rows.get(r) ?? new Map<number, string>()
    values.set(c, value)
    rows.set(r, values)
  }
  if (headers.some((value, i) => rows.get(0)?.get(i) !== value)) {
    rowError(1, '表头应依次为「章名称」「节名称」，请使用模板。')
  }
  const rowNumbers = [...rows.keys()].filter(row => row > 0).sort((a, b) => a - b)
  if (!rowNumbers.length) throw new Error('工作表没有目录数据，请从第 2 行开始填写。')
  if (rowNumbers.length > rowLimit) rowError(rowNumbers[rowLimit] + 1, `数据超过 ${rowLimit} 行，请减少后重新选择。`)

  const chapters = new Map<string, Chapter>()
  let current: Chapter | undefined
  for (const r of rowNumbers) {
    const values = rows.get(r)!
    const chapterTitle = values.get(0)
    const sectionTitle = values.get(1)
    if ((chapterTitle?.length ?? 0) > 180 || (sectionTitle?.length ?? 0) > 180) rowError(r + 1, '章名称和节名称各限 180 字。')
    if (chapterTitle) {
      current = chapters.get(chapterTitle) ?? { id: createId(), title: chapterTitle, entryOrder: chapters.size + 1, sections: [] }
      chapters.set(chapterTitle, current)
    }
    if (!current) rowError(r + 1, '请先填写所属章名称。')
    if (sectionTitle) {
      if (current.sections.some(section => section.title === sectionTitle)) rowError(r + 1, `「${current.title}」下的节名称「${sectionTitle}」重复。`)
      current.sections.push({ id: createId(), title: sectionTitle, entryOrder: current.sections.length + 1 })
    }
  }
  return [...chapters.values()]
}

export async function readOutlineFile(file: File): Promise<Chapter[]> {
  if (!/\.xlsx?$/i.test(file.name)) throw new Error('请选择 XLS 或 XLSX 文件。')
  const bytes = new Uint8Array(await file.arrayBuffer())
  const zipped = bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 3 && bytes[3] === 4
  const compound = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1].every((byte, i) => bytes[i] === byte)
  const biff = bytes[0] === 0x09 && [0, 2, 4, 8].includes(bytes[1])
  if (/\.xlsx$/i.test(file.name) ? !zipped : !(compound || biff)) throw new Error('文件内容与 Excel 格式不符，请用 Excel 重新另存文件。')
  if (!zipped) set_cptable(await import('xlsx/dist/cpexcel.full.mjs'))
  let sheet: WorkSheet
  try {
    const workbook = read(bytes, { type: 'array', sheets: 0, cellHTML: false })
    sheet = workbook.Sheets[workbook.SheetNames[0]]
    if (!sheet) throw new Error()
  } catch {
    throw new Error('无法读取第一张工作表，请检查文件是否损坏或加密。')
  }
  return fromFirstSheet(sheet)
}

export function templateBlob(): Blob {
  const sheet = utils.aoa_to_sheet([
    headers,
    ['集合与常用逻辑用语', '集合的概念'],
    ['集合与常用逻辑用语', '集合间的基本关系'],
    ['函数的概念与性质', '函数的概念'],
  ])
  sheet['!cols'] = [{ wch: 30 }, { wch: 36 }]
  const book = utils.book_new()
  utils.book_append_sheet(book, sheet, '章节目录')
  return new Blob([write(book, { type: 'array', bookType: 'xlsx' })], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}
