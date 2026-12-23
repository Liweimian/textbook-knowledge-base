import { MetisDialog } from '@yuanfudao/metis-web-component/dist/MetisDialog'
import { MetisSelect } from '@yuanfudao/metis-web-component/dist/MetisSelect'
import { useState } from 'react'
import {
  EditionYearPicker,
  textbookVersions,
} from '../../components/EditionYearPicker'
import { stages, subjectsByStage, type Stage } from '../../types'
import {
  grades,
  regions,
  schools,
  validateRecord,
  years,
  type ConfigRecord,
} from './model'
import { RegionSelector } from './RegionSelector'
import { highSchoolTextbooks, textbookChoices } from './textbooks'
const opts = (items: readonly string[]) =>
  items.map((value) => ({ label: value, value }))
export function ConfigEditor({
  scope,
  current,
  target,
  stage,
  onClose,
  onSave,
}: {
  scope: 'region' | 'school'
  current?: ConfigRecord
  target?: string
  stage: Stage
  onClose: () => void
  onSave: (r: ConfigRecord[]) => boolean
}) {
  const [draft, setDraft] = useState<ConfigRecord>(() =>
    current
      ? {
          ...current,
          selectedTextbooks:
            current.stage === '高中'
              ? current.selectedTextbooks ?? highSchoolTextbooks(current)
              : undefined,
        }
      : {
          id: crypto.randomUUID(),
          scope,
          targetId:
            target || (scope === 'region' ? regions[0].id : schools[0].id),
          year: years[0],
          stage,
          subject: '数学',
          grade: grades[stage][0],
          term: stage === '高中' ? '全年' : '上学期',
          version: '人教版',
          edition: '2019',
          selectedTextbooks:stage==='高中'?highSchoolTextbooks({stage,subject:'数学',version:'人教版',edition:'2019'}):undefined,
          enabled: true,
          textbookStatus: stage === '高中' ? undefined : '未启用',
        }
  )
  const [selectedGrades, setSelectedGrades] = useState<string[]>(
    current?.grade ? [current.grade] : []
  )
  const [error, setError] = useState('')
  const patch = (value: Partial<ConfigRecord>) => {
    const changed = ['stage', 'subject', 'grade', 'term'].some(
      (key) =>
        key in value &&
        value[key as keyof ConfigRecord] !== draft[key as keyof ConfigRecord]
    )
    const next = { ...draft, ...value }
    if (
      next.stage === '高中' &&
      ['version', 'edition', 'subject', 'stage'].some((k) => k in value)
    )
      value.selectedTextbooks = highSchoolTextbooks(next)
    if (value.stage) setSelectedGrades([])
    setDraft({
      ...draft,
      ...value,
      ...(changed
        ? {
            textbookId: undefined,
            textbookName: undefined,
            textbookStatus: value.stage === '高中' ? undefined : '未启用',
          }
        : {}),
    })
  }
  const choices = draft.stage === '高中' ? [] : textbookChoices(draft)
  function submit() {
    try {
      if (
        draft.stage !== '高中' &&
        (!draft.textbookName || !draft.textbookStatus)
      )
        throw Error('请选择教材和教材状态。')
      if (draft.stage === '高中' && !selectedGrades.length)
        throw Error('请至少选择一个年级。')
      if (draft.stage === '高中' && !draft.selectedTextbooks?.length)
        throw Error('请至少选择一本教材。')
      const selections =
        draft.stage === '高中' ? selectedGrades : [draft.grade!]
      const rows = selections.map((grade, index) => ({
        ...draft,
        id: index ? crypto.randomUUID() : draft.id,
        grade,
        version: draft.version.trim(),
        textbookName: draft.stage === '高中' ? undefined : draft.textbookName,
        textbookStatus:
          draft.stage === '高中' ? undefined : draft.textbookStatus,
      }))
      rows.forEach(validateRecord)
      if (!onSave(rows)) setError('保存失败，请检查配置后重试。')
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败')
    }
  }
  return (
    <MetisDialog
      open
      title={(current ? '编辑' : '新增') + '教材配置'}
      width={700}
      okText="保存"
      cancelText="取消"
      onCancel={onClose}
      onOk={submit}
      maskClosable={false}
    >
      <div className="config-form">
        <label>{scope === 'region' ? '区域' : '学校'}</label>
        {scope === 'region' ? (
          <RegionSelector
            value={draft.targetId}
            disabled={!!current}
            onChange={(targetId) => patch({ targetId })}
          />
        ) : (
          <MetisSelect
            aria-label="配置对象"
            value={draft.targetId}
            disabled
            options={schools.map((r) => ({
              label: r.name + '（' + r.id + '）',
              value: r.id,
            }))}
            onChange={(targetId) => patch({ targetId })}
          />
        )}
        <label>学年</label>
        <MetisSelect
          aria-label="配置学年"
          value={draft.year}
          options={opts(years)}
          onChange={(year) => patch({ year })}
        />
        <label>学段</label>
        <MetisSelect
          aria-label="配置学段"
          value={draft.stage}
          options={opts(stages)}
          onChange={(stage: Stage) =>
            patch({
              stage,
              grade: grades[stage][0],
              term: stage === '高中' ? '全年' : '上学期',
              subject: '数学',
            })
          }
        />
        <label>科目</label>
        <MetisSelect
          aria-label="配置科目"
          value={draft.subject}
          options={opts(subjectsByStage[draft.stage])}
          onChange={(subject) => patch({ subject })}
        />
        {draft.stage === '高中' && (
          <>
            <label>年级</label>
            <MetisSelect
              aria-label="配置年级"
              mode="multiple"
              value={selectedGrades}
              options={opts(grades.高中)}
              onChange={setSelectedGrades}
            />
          </>
        )}
        {draft.stage !== '高中' && (
          <>
            <label>年级</label>
            <MetisSelect
              aria-label="配置年级"
              value={draft.grade}
              options={opts(grades[draft.stage])}
              onChange={(grade) => patch({ grade })}
            />
            <label>学期</label>
            <MetisSelect
              aria-label="配置学期"
              value={draft.term}
              options={opts(['全年', '上学期', '下学期'])}
              onChange={(term) => patch({ term })}
            />
          </>
        )}
        {draft.stage === '高中' ? (
          <>
            <label>教材版本</label>
            <MetisSelect
              aria-label="教材版本"
              placeholder="请选择教材版本"
              showSearch
              optionFilterProp="label"
              value={draft.version || undefined}
              options={opts([
                ...new Set([
                  ...textbookVersions,
                  ...(draft.version ? [draft.version] : []),
                ]),
              ])}
              onChange={(version) => patch({ version, edition: '' })}
            />
            <label>版次</label>
            <EditionYearPicker
              label="教材版次"
              value={draft.edition}
              onChange={(edition) => patch({ edition })}
              disabled={!draft.version}
            />
            <label>教材</label>
            <MetisSelect
              aria-label="高中教材"
              maxTagCount={3}
              maxTagPlaceholder={items=>`另${items.length}本`}
              mode="multiple"
              placeholder="选择版本、版次后默认全选"
              value={draft.selectedTextbooks?.map((b) => b.id) ?? []}
              options={highSchoolTextbooks(draft).map((b) => ({
                value: b.id,
                label: b.name,
              }))}
              onChange={(ids: string[]) =>
                patch({
                  selectedTextbooks: highSchoolTextbooks(draft).filter((b) =>
                    ids.includes(b.id)
                  ),
                })
              }
            />
          </>
        ) : (
          <>
            <label>教材</label>
            <MetisSelect
              aria-label="教材"
              placeholder="请选择教材"
              value={draft.textbookName}
              showSearch
              optionFilterProp="label"
              options={choices.map((c) => ({ label: c.name, value: c.name }))}
              onChange={(name) => {
                const selected = choices.find((c) => c.name === name)!
                patch({
                  textbookId: selected.id,
                  textbookName: name,
                  version: selected.version,
                  edition: selected.edition,
                })
              }}
            />
            <label>教材状态</label>
            <MetisSelect
              aria-label="教材状态"
              value={draft.textbookStatus ?? '已启用'}
              options={opts(['未启用', '已启用'])}
              onChange={(textbookStatus) => patch({ textbookStatus })}
            />
          </>
        )}
        {error && (
          <p role="alert" className="config-error">
            {error}
          </p>
        )}
      </div>
    </MetisDialog>
  )
}
