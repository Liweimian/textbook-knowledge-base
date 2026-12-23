import {appendConfigurationInstructions} from './templateInstructions'
import { MetisButton } from '@yuanfudao/metis-web-component/dist/MetisButton'
import { MetisDialog } from '@yuanfudao/metis-web-component/dist/MetisDialog'
import { useRef, useState } from 'react'
import { read, utils, writeFile } from 'xlsx'
import { stages, type Stage } from '../../types'
import { dimension, grades, validateRecord, type ConfigRecord } from './model'
import { expandHighSchoolSelection, textbookChoices } from './textbooks'
const headers = [
  '区域id',
  '学段',
  '学科',
  '年级',
  '学期',
  '学年',
  '教材版本',
  '版次',
  '教材id',
  '教材状态',
]
const legacyHeaders = [
  '对象编号',
  '学年',
  '学段',
  '科目',
  '教材版本',
  '版次',
  '年级',
  '学期',
  '教材',
  '教材状态',
]
export function downloadConfigTemplate(scope: 'region' | 'school') {
  const sheet = utils.aoa_to_sheet([
    headers,
    [
      scope === 'region' ? '110105' : 'demo-school-a',
      '高中',
      '数学',
      '高一',
      '',
      '2025-2026',
      '人教版',
      '2024',
      '',
      '',
    ],
    [scope==='region'?'110105':'demo-school-a','高中','数学','高二;高三','','2025-2026','人教版','2020','',''],
  ])
  sheet['!cols'] = headers.map(() => ({ wch: 20 }))
  const wb = utils.book_new()
  utils.book_append_sheet(wb, sheet, '教材配置')
  appendConfigurationInstructions(wb)
  writeFile(wb, (scope === 'region' ? '区域' : '学校') + '教材配置模板.xlsx')
}
export function ConfigImport({
  scope,
  onClose,
  onSave,
}: {
  scope: 'region' | 'school'
  onClose: () => void
  onSave: (rows: ConfigRecord[]) => boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  const [rows, setRows] = useState<ConfigRecord[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('')
  async function parse(file?: File) {
    if (!file) return
    setRows([])
    setError('')
    setName(file.name)
    setBusy(true)
    try {
      if (!/\.xlsx$/i.test(file.name))
        throw Error('请选择下载模板填写的 XLSX 文件。')
      const wb = read(await file.arrayBuffer(), {
        type: 'array',
        cellDates: false,
      })
      const sheet = wb.Sheets[wb.SheetNames[0]]
      if (!sheet) throw Error('文件中没有工作表。')
      const range = utils.decode_range(sheet['!ref'] || 'A1')
      if (range.e.r > 2000) throw Error('最多导入2000条配置。')
      const values = utils.sheet_to_json<unknown[]>(sheet, {
        header: 1,
        defval: '',
        raw: false,
        blankrows: true,
      })
      const legacy = values[0]?.[0] === '对象编号'
      if (
        (legacy ? legacyHeaders : headers).some((h, i) => values[0]?.[i] !== h)
      )
        throw Error('表头与模板不一致，请重新下载模板。')
      const parsed: ConfigRecord[] = []
      for (let i = 1; i < values.length; i++) {
        const cols = values[i].map((v) => String(v).trim())
        if (cols.every((v) => !v)) continue
        try {
          const ordered = legacy
            ? cols
            : [
                cols[0],
                cols[5],
                cols[1],
                cols[2],
                cols[6],
                cols[7],
                cols[3],
                cols[4],
                cols[8],
                cols[9],
              ]
          const [
            targetId,
            yearValue,
            stage,
            subject,
            version,
            edition,
            gradeValue,
            termValue,
            textbookValue,
            statusValue,
          ] = ordered
          if (!stages.includes(stage as Stage))
            throw Error('学段应为小学、初中或高中。')
          const high = stage === '高中'
          if (high && (statusValue || (termValue && termValue !== '全年')))
            throw Error('高中学期、教材状态请留空。')
          const grade = grades[stage as Stage].includes(gradeValue)
            ? gradeValue
            : grades[stage as Stage][
                Number(gradeValue) - (stage === '初中' ? 7 : 1)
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
          const r: ConfigRecord = {
            id: crypto.randomUUID(),
            scope,
            targetId,
            year,
            stage: stage as Stage,
            subject,
            version,
            edition,
            grade: high ? undefined : grade,
            term: high ? '全年' : term,
            enabled: true,
          }
          if (!high) {
            const status =
              statusValue === '1'
                ? '已启用'
                : statusValue === '0'
                ? '未启用'
                : statusValue
            if (!textbookValue || !['已启用', '未启用'].includes(status))
              throw Error('请填写教材ID与教材状态（1/0）。')
            const selected = textbookChoices(r).find((t) =>
              legacy ? t.name === textbookValue : t.id === textbookValue
            )
            if (!selected)
              throw Error('教材ID与学段、科目、年级、学期不匹配或尚未收录。')
            Object.assign(r, {
              textbookId: selected.id,
              textbookName: selected.name,
              version: selected.version,
              edition: selected.edition,
              textbookStatus: status,
            })
          }
          if (high) {
            const expanded = expandHighSchoolSelection(
              r,
              gradeValue,
              textbookValue
            )
            expanded.forEach(validateRecord)
            parsed.push(...expanded)
          } else {
            validateRecord(r)
            parsed.push(r)
          }
        } catch (e) {
          throw Error(
            `第${i + 1}行：${e instanceof Error ? e.message : '数据有误'}`
          )
        }
      }
      if (!parsed.length) throw Error('文件没有配置数据。')
      const unique = new Set(parsed.map((r) => r.targetId + '|' + dimension(r)))
      if (unique.size !== parsed.length)
        throw Error('文件包含相同对象和配置范围的重复记录。')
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
      title="导入教材配置"
      width={640}
      okText="确认导入"
      cancelText="取消"
      onCancel={onClose}
      okButtonProps={{ disabled: busy || !rows.length || !!error }}
      onOk={() => {
        if (!onSave(rows)) setError('导入保存失败，请检查数据后重试。')
      }}
      maskClosable={false}
    >
      <div className="config-import">
        <p>
          高中年级必填，可用分号多选；教材ID留空默认全选，也可用分号指定多个ID。
        </p>
        <div>
          <MetisButton onClick={() => input.current?.click()} loading={busy}>
            选择 XLSX 文件
          </MetisButton>
          <MetisButton
            type="link"
            onClick={() => downloadConfigTemplate(scope)}
          >
            下载模板
          </MetisButton>
        </div>
        <input
          hidden
          ref={input}
          type="file"
          accept=".xlsx"
          aria-label="选择配置文件"
          onChange={(e) => {
            void parse(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        {name && <p>{name}</p>}
        {error && (
          <p role="alert" className="config-error">
            {error}
          </p>
        )}
        {rows.length > 0 && (
          <>
            <p>已读取 {rows.length} 条，确认后统一保存。</p>
            <div className="config-preview">
              {rows.slice(0, 20).map((r) => (
                <div key={r.id}>
                  {r.targetId} · {r.stage}
                  {r.subject} · {r.version}（{r.edition}）
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </MetisDialog>
  )
}
