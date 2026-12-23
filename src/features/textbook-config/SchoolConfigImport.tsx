import {appendConfigurationInstructions} from './templateInstructions'
import { MetisButton } from '@yuanfudao/metis-web-component/dist/MetisButton'
import { MetisDialog } from '@yuanfudao/metis-web-component/dist/MetisDialog'
import { useRef, useState } from 'react'
import { read, utils, writeFile } from 'xlsx'
import type { Stage } from '../../types'
import { dimension, grades, validateRecord, type ConfigRecord } from './model'
import { expandHighSchoolSelection, textbookChoices } from './textbooks'
const headers = [
  '学校id',
  '学段',
  '学科',
  '年级',
  '学期（第一学期，第二学期，全册）',
  '学年',
  '教材版本',
  '版次',
  '教材id',
  '教材状态（1启用 0不启用）',
]
export function downloadSchoolTemplate(schoolId: string, stage: Stage) {
  const data =
    stage === '高中'
      ? [schoolId, '高中', '数学', '高一', '', '2025', '人教版', '2024', '', '']
      : [
          schoolId,
          stage,
          stage === '小学' ? '语文' : '数学',
          stage === '小学' ? '1' : '7',
          '第二学期',
          '2025',
          '',
          '',
          stage === '小学' ? '1001137' : 'ms-math-2019-7b',
          '0',
        ]
  const workbook = utils.book_new()
  const sheet = utils.aoa_to_sheet([headers, data,...(stage==='高中'?[[schoolId,'高中','数学','高二;高三','','2025','人教版','2020','','']]:[])])
  sheet['!cols'] = headers.map(() => ({ wch: 23 }))
  utils.book_append_sheet(workbook, sheet, '学校教材配置')
  appendConfigurationInstructions(workbook)
  writeFile(workbook, '学校教材配置模板.xlsx')
}
export function SchoolConfigImport({
  schoolId,
  stage,
  onClose,
  onSave,
}: {
  schoolId: string
  stage: Stage
  onClose: () => void
  onSave: (rows: ConfigRecord[]) => boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  const [rows, setRows] = useState<ConfigRecord[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function parse(file?: File) {
    if (!file) return
    setError('')
    setRows([])
    setBusy(true)
    try {
      if (!/\.xlsx$/i.test(file.name)) throw Error('请选择 XLSX 文件。')
      const wb = read(await file.arrayBuffer(), { type: 'array' })
      const sheet = wb.Sheets[wb.SheetNames[0]]
      if (!sheet) throw Error('工作表为空。')
      if (utils.decode_range(sheet['!ref'] || 'A1').e.r > 2000)
        throw Error('最多导入2000条记录。')
      const values = utils.sheet_to_json<unknown[]>(sheet, {
        header: 1,
        raw: false,
        defval: '',
        blankrows: true,
      })
      const legacy = values[0]?.[5] === '教材id'
      if (
        legacy
          ? values[0]?.[0] !== '学校id'
          : headers.some((h, i) => values[0]?.[i] !== h)
      )
        throw Error('请使用学校教材配置模板。')
      const parsed: ConfigRecord[] = []
      for (let i = 1; i < values.length; i++) {
        const cols = values[i].map((v) => String(v).trim())
        if (cols.every((c) => !c)) continue
        try {
          const ordered = legacy
            ? cols
            : [
                cols[0],
                cols[2],
                cols[3],
                cols[4],
                cols[5],
                cols[8],
                cols[9],
                cols[1],
                cols[6],
                cols[7],
              ]
          const [
            id,
            subject,
            gradeValue,
            termValue,
            yearValue,
            textbookId,
            status,
            stageValue,
            version,
            edition,
          ] = ordered
          if (id !== schoolId) throw Error('学校id与当前查询学校不一致。')
          const selectedStage = (stageValue || stage) as Stage
          if (!['小学', '初中', '高中'].includes(selectedStage))
            throw Error('阶段应为小学、初中或高中。')
          const numericGrade = Number(gradeValue)
          const grade = grades[selectedStage].includes(gradeValue)
            ? gradeValue
            : grades[selectedStage][
                numericGrade - (selectedStage === '初中' ? 7 : 1)
              ]
          const term =
            termValue === '第一学期'
              ? '上学期'
              : termValue === '第二学期'
              ? '下学期'
              : termValue === '全册'
              ? '全年'
              : termValue
          const year = /^\d{4}$/.test(yearValue)
            ? yearValue + '-' + (Number(yearValue) + 1)
            : yearValue
          const row: ConfigRecord = {
            id: crypto.randomUUID(),
            scope: 'school',
            targetId: schoolId,
            year,
            stage: selectedStage,
            subject,
            grade: selectedStage === '高中' ? undefined : grade,
            term: selectedStage === '高中' ? '全年' : term,
            version,
            edition,
            enabled: true,
          }
          if (selectedStage === '高中') {
            if (status || (termValue && termValue !== '全年'))
              throw Error('高中学期、教材状态请留空。')
            const expanded = expandHighSchoolSelection(
              row,
              gradeValue,
              textbookId
            )
            expanded.forEach(validateRecord)
            parsed.push(...expanded)
            continue
          } else {
            if (!textbookId || !['0', '1'].includes(status))
              throw Error('教材id必填，教材状态应为1或0。')
            const selected = textbookChoices(row).find(
              (t) => t.id === textbookId
            )
            if (!selected)
              throw Error(
                '教材id与当前阶段、学科、年级、学期不匹配，或尚未收录。'
              )
            Object.assign(row, {
              textbookId,
              textbookName: selected.name,
              version: selected.version,
              edition: selected.edition,
              textbookStatus: status === '1' ? '已启用' : '未启用',
            })
          }
          validateRecord(row)
          parsed.push(row)
        } catch (e) {
          throw Error(
            `第${i + 1}行：${e instanceof Error ? e.message : '配置有误'}`
          )
        }
      }
      if (!parsed.length) throw Error('没有导入数据。')
      if (new Set(parsed.map(dimension)).size !== parsed.length)
        throw Error('文件包含相同配置范围的重复记录。')
      setRows(parsed)
    } catch (e) {
      setError(e instanceof Error ? e.message : '读取失败')
    } finally {
      setBusy(false)
    }
  }
  return (
    <MetisDialog
      open
      title="导入学校教材配置"
      width={620}
      okText="确认导入"
      cancelText="取消"
      onCancel={onClose}
      onOk={() => {
        if (!onSave(rows)) setError('保存失败，请检查配置。')
      }}
      okButtonProps={{ disabled: !rows.length || busy || !!error }}
    >
      <div className="config-import">
        <div>
          <MetisButton loading={busy} onClick={() => input.current?.click()}>
            选择 XLSX 文件
          </MetisButton>
          <MetisButton
            type="link"
            onClick={() => downloadSchoolTemplate(schoolId, stage)}
          >
            下载模板
          </MetisButton>
        </div>
        <input
          ref={input}
          hidden
          type="file"
          accept=".xlsx"
          aria-label="学校配置文件"
          onChange={(e) => {
            void parse(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        {error && (
          <p role="alert" className="config-error">
            {error}
          </p>
        )}
        {rows.length > 0 && (
          <p>
            已读取 {rows.length} 条，学校ID {schoolId}
          </p>
        )}
      </div>
    </MetisDialog>
  )
}
