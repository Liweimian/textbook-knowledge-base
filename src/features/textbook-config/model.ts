import { subjectsByStage, type Stage } from '../../types'
export interface ConfigRecord {
  id: string
  scope: 'region' | 'school'
  targetId: string
  year: string
  stage: Stage
  subject: string
  grade?: string
  term: string
  version: string
  edition: string
  selectedTextbooks?: { id: string; name: string }[]
  textbookId?: string
  textbookStatus?: '已启用' | '未启用'
  textbookName?: string
  enabled: boolean
}
export const regions = [
  { id: '110105', name: '北京市朝阳区（演示）' },
  { id: 'demo-haidian', name: '北京市海淀区（演示）' },
]
export const schools = [
  { id: '5033955', name: '示例学校', regionId: '110105' },
  { id: 'demo-school-a', name: '朝阳区示例学校一', regionId: '110105' },
  { id: 'demo-school-b', name: '朝阳区示例学校二', regionId: '110105' },
]
export const years = ['2026-2027', '2025-2026', '2024-2025']
export const grades: Record<Stage, string[]> = {
  小学: ['一年级', '二年级', '三年级', '四年级', '五年级', '六年级'],
  初中: ['七年级', '八年级', '九年级'],
  高中: ['高一', '高二', '高三'],
}
const key = 'textbook-config-demo.v1'
export const sampleRecords: ConfigRecord[] = [
  {
    id: 'screenshot-primary-1',
    scope: 'region',
    targetId: '110105',
    year: '2025-2026',
    stage: '小学',
    subject: '语文',
    grade: '一年级',
    term: '下学期',
    version: '统编版',
    edition: '2024',
    textbookName: '统编版(2024) 一年级下册(1001137)',
    enabled: true,
  },
  {
    id: 'screenshot-primary-2',
    scope: 'region',
    targetId: '110105',
    year: '2025-2026',
    stage: '小学',
    subject: '语文',
    grade: '二年级',
    term: '下学期',
    version: '统编版',
    edition: '2021',
    textbookName: '统编版(2021) 二年级下册(1000436)',
    enabled: true,
  },
  {
    id: 'r-math',
    scope: 'region',
    targetId: '110105',
    year: years[0],
    stage: '高中',
    subject: '数学',
    term: '全年',
    version: '人教A版',
    edition: '2019',
    enabled: true,
  },
  {
    id: 'r-physics',
    scope: 'region',
    targetId: '110105',
    year: years[0],
    stage: '高中',
    subject: '物理',
    term: '全年',
    version: '人教版',
    edition: '2019',
    enabled: true,
  },
  {
    id: 'r-chemistry',
    scope: 'region',
    targetId: '110105',
    year: years[0],
    stage: '高中',
    subject: '化学',
    term: '全年',
    version: '人教版',
    edition: '2019',
    enabled: true,
  },
  {
    id: 'r-middle',
    scope: 'region',
    targetId: '110105',
    year: years[0],
    stage: '初中',
    grade: '七年级',
    subject: '数学',
    term: '上学期',
    version: '人教版',
    edition: '2024',
    enabled: true,
  },
  {
    id: 's-math',
    scope: 'school',
    targetId: 'demo-school-a',
    year: years[0],
    stage: '高中',
    subject: '数学',
    term: '全年',
    version: '人教B版',
    edition: '2019',
    enabled: true,
  },
]
for (const grade of ['高一', '高二', '高三']) {
  const edition = grade === '高一' ? '2024' : '2020'
  sampleRecords.push({
    id: 'demo-2025-' + grade,
    scope: 'region',
    targetId: '110105',
    year: '2025-2026',
    stage: '高中',
    subject: '数学',
    grade,
    term: '全年',
    version: '人教版',
    edition,
    enabled: true,
    selectedTextbooks: [
      '必修第一册',
      '必修第二册',
      '选择性必修第一册',
      '选择性必修第二册',
      '选择性必修第三册',
    ].map((name, i) => ({
      id: edition + String(i + 1).padStart(3, '0'),
      name,
    })),
  })
}
export function loadConfigs(): ConfigRecord[] {
  const raw = localStorage.getItem(key)
  if (!raw)
    return structuredClone(sampleRecords).flatMap((r) =>
      r.stage === '高中' && !r.grade
        ? grades.高中.map((grade, i) => ({
            ...r,
            id: i ? r.id + '-grade-' + grade : r.id,
            grade,
          }))
        : r
    )
  const data = JSON.parse(raw)
  if (
    !Array.isArray(data) ||
    data.some(
      (r) =>
        !r.id ||
        !r.targetId ||
        !['school', 'region'].includes(r.scope) ||
        !['小学', '初中', '高中'].includes(r.stage) ||
        !r.version ||
        !r.edition
    )
  )
    throw Error('配置数据读取失败，请检查浏览器保存数据。')
  for (const row of data) {
    if (row.stage !== '高中' && !row.textbookStatus)
      row.textbookStatus = '已启用'
    if (row.scope === 'region' && row.targetId === '10010')
      row.targetId = '110105'
  }
  for (const row of sampleRecords.filter(
    (r) => r.id.startsWith('screenshot-')
  )) {
    if (!data.some((r) => r.id === row.id)) data.push(structuredClone(row))
  }
  return data.flatMap((r) =>
    r.stage === '高中' && !r.grade
      ? grades.高中.map((grade, i) => ({
          ...r,
          id: i ? r.id + '-grade-' + grade : r.id,
          grade,
        }))
      : r
  )
}
export function saveConfigs(records: ConfigRecord[]) {
  localStorage.setItem(key, JSON.stringify(records))
}
export const dimension = (r: ConfigRecord) =>
  [r.year, r.stage, r.grade ?? '', r.term, r.subject].join('|')
export function validateRecord(record: ConfigRecord) {
  if (!subjectsByStage[record.stage]?.includes(record.subject))
    throw Error('科目与学段不匹配。')
  if (
    !record.targetId ||
    !record.year ||
    !record.subject ||
    !record.version.trim()
  )
    throw Error('请填写完整配置。')
  if (
    !/^\d{4}-\d{4}$/.test(record.year) ||
    Number(record.year.slice(5)) !== Number(record.year.slice(0, 4)) + 1
  )
    throw Error('学年请填写连续年份，如2026-2027。')
  if (!/^\d{4}$/.test(record.edition)) throw Error('版次请填写四位年份。')
  if (
    record.stage !== '高中' &&
    !grades[record.stage].includes(record.grade ?? '')
  )
    throw Error('请选择对应年级。')
  if (record.stage === '高中' && !grades.高中.includes(record.grade ?? ''))
    throw Error('请选择高中年级。')
  if (!['全年', '上学期', '下学期'].includes(record.term))
    throw Error('学期应为全年、上学期或下学期。')
  if (
    record.scope === 'region' &&
    !regions.some((r) => r.id === record.targetId)
  )
    throw Error('区域编号不存在于演示区域列表。')
  if (
    record.scope === 'school' &&
    !schools.some((s) => s.id === record.targetId)
  )
    throw Error('学校编号不存在于演示学校列表。')
}
export function upsertConfigs(
  current: ConfigRecord[],
  incoming: ConfigRecord[]
) {
  const next = [...current]
  const seen = new Set<string>()
  for (const row of incoming) {
    validateRecord(row)
    const k = [row.scope, row.targetId, dimension(row)].join('|')
    if (seen.has(k)) throw Error('导入文件包含相同范围的重复配置。')
    seen.add(k)
    const existingId = next.findIndex((r) => r.id === row.id)
    const matchingDimension = next.findIndex(
      (r) =>
        r.scope === row.scope &&
        r.targetId === row.targetId &&
        dimension(r) === dimension(row)
    )
    if (
      existingId >= 0 &&
      matchingDimension >= 0 &&
      existingId !== matchingDimension
    ) {
      throw Error('目标范围已有教材配置，请编辑对应记录。')
    }
    const i = existingId >= 0 ? existingId : matchingDimension
    if (i < 0) next.push(row)
    else next[i] = { ...row, id: next[i].id }
  }
  return next
}
export function effectiveRecords(records: ConfigRecord[], schoolId: string) {
  const school = schools.find((s) => s.id === schoolId)
  if (!school) return []
  const local = records.filter(
    (r) => r.scope === 'school' && r.targetId === schoolId && r.enabled
  )
  const regional = records.filter(
    (r) => r.scope === 'region' && r.targetId === school.regionId && r.enabled
  )
  const map = new Map(
    regional.map((r) => [dimension(r), { ...r, schoolId, source: '区域配置' }])
  )
  for (const r of local)
    map.set(dimension(r), { ...r, schoolId, source: '学校配置' })
  return [...map.values()]
}

export function textbookMetadata(record: ConfigRecord) {
  if (record.stage === '高中')
    return {
      name: record.selectedTextbooks?.map((b) => b.name).join('、') ?? '',
      version: record.version,
      edition: record.edition,
    }
  const name =
    record.textbookName ??
    `${record.version}(${record.edition}) ${record.grade ?? ''}`
  const match = /^(.+?)[（(](\d{4})[）)]/.exec(name)
  return {
    name,
    version: match?.[1].trim() ?? record.version,
    edition: match?.[2] ?? record.edition,
  }
}
