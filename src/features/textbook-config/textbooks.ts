import { bookTitle, editionTitle, loadCatalog } from '../../services/catalog'
import type { ConfigRecord } from './model'
export function textbookChoices(record: ConfigRecord) {
  const catalog = loadCatalog()
  const choices = catalog.books
    .filter(
      (b) =>
        b.stage === record.stage &&
        b.subject === record.subject &&
        b.grade === record.grade &&
        (record.term === '全年' ||
          b.term === (record.term === '上学期' ? '上册' : '下册'))
    )
    .map((b) => {
      const edition = catalog.editions.find((e) => e.id === b.editionId)!
      return {
        id: b.id,
        name: editionTitle(edition) + ' ' + bookTitle(b),
        version: edition.name,
        edition: String(edition.year),
      }
    })
  if (
    record.textbookName &&
    !choices.some((c) => c.name === record.textbookName)
  )
    choices.push({
      id: record.textbookName,
      name: record.textbookName,
      version: record.version,
      edition: record.edition,
    })
  const examples = [
    { grade: '一年级', edition: '2024', id: '1001137' },
    { grade: '二年级', edition: '2021', id: '1000436' },
  ]
  if (
    record.stage === '小学' &&
    record.subject === '语文' &&
    record.term === '下学期'
  )
    for (const e of examples.filter((e) => e.grade === record.grade)) {
      const name = `统编版(${e.edition}) ${e.grade}下册(${e.id})`
      if (!choices.some((c) => c.name === name))
        choices.push({ id: e.id, name, version: '统编版', edition: e.edition })
    }
  return choices
}

export function highSchoolTextbooks(record: Pick<ConfigRecord,'stage'|'subject'|'version'|'edition'>) {
  const catalog = loadCatalog()
  const editions = catalog.editions.filter(
    (e) =>
      e.stage === '高中' &&
      e.subject === record.subject &&
      e.name === record.version &&
      String(e.year) === record.edition
  )
  const books = catalog.books
    .filter((b) => editions.some((e) => e.id === b.editionId))
    .map((b) => ({ id: b.id, name: bookTitle(b) }))
  if (books.length) return books
  if(record.stage==='高中'&&record.subject==='数学'&&record.version==='人教版'&&record.edition==='2019'){
    return ['必修第一册','必修第二册','必修第三册','选修第一册','选修第二册'].map((name,i)=>({id:'2019'+String(i+1).padStart(3,'0'),name}))
  }

  if (
    record.subject === '数学' &&
    record.version === '人教版' &&
    ['2024', '2020'].includes(record.edition)
  )
    return [
      '必修第一册',
      '必修第二册',
      '选择性必修第一册',
      '选择性必修第二册',
      '选择性必修第三册',
    ].map((name, i) => ({
      id: record.edition + String(i + 1).padStart(3, '0'),
      name,
    }))
  return []
}

export function expandHighSchoolSelection(
  record: ConfigRecord,
  gradeText: string,
  idsText: string
) {
  const selectedGrades = gradeText
    .split(/[,，;；、]/)
    .map((g) => g.trim())
    .filter(Boolean)
  if (
    !selectedGrades.length ||
    selectedGrades.some((g) => !['高一', '高二', '高三'].includes(g))
  )
    throw Error('请选择高中年级，多选用分号分隔。')
  if (new Set(selectedGrades).size !== selectedGrades.length)
    throw Error('年级不能重复。')
  const available = highSchoolTextbooks(record)
  const ids = idsText
    ? idsText.split(/[,，;；、]/).map((v) => v.trim())
    : available.map((b) => b.id)
  if (!ids.length || ids.some((id) => !available.some((b) => b.id === id)))
    throw Error('当前版本版次没有对应教材，请检查教材ID。')
  return selectedGrades.map((grade, i) => ({
    ...record,
    id: i ? crypto.randomUUID() : record.id,
    grade,
    selectedTextbooks: available.filter((b) => ids.includes(b.id)),
  }))
}
