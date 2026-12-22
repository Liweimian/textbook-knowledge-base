import {EditionYearPicker,textbookVersions} from '../../components/EditionYearPicker'
import { MetisDialog } from '@yuanfudao/metis-web-component/dist/MetisDialog'
import { MetisInput } from '@yuanfudao/metis-web-component/dist/MetisInput'
import { MetisSelect } from '@yuanfudao/metis-web-component/dist/MetisSelect'
import { useState } from 'react'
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
  onSave: (r: ConfigRecord) => boolean
}) {
  const [draft, setDraft] = useState<ConfigRecord>(() =>
    current
      ? { ...current }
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
          enabled: true,
        }
  )
  const [error, setError] = useState('')
  const patch = (value: Partial<ConfigRecord>) =>
    setDraft({ ...draft, ...value })
  function submit() {
    try {
      validateRecord(draft)
      if (
        !onSave({
          ...draft,
          version: draft.version.trim(),
          textbookName:
            current &&
            draft.version === current.version &&
            draft.edition === current.edition &&
            draft.grade === current.grade &&
            draft.term === current.term &&
            draft.stage === current.stage
              ? current.textbookName
              : undefined,
        })
      )
        setError('保存失败，请检查配置后重试。')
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
            disabled={!!current}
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
        <label>教材版本</label>
        <MetisSelect aria-label="教材版本" placeholder="请选择教材版本" showSearch optionFilterProp="label" value={draft.version||undefined} options={opts([...new Set([...textbookVersions,...(draft.version?[draft.version]:[])])])} onChange={version=>patch({version,edition:''})}/>
        <label>版次</label>
        <EditionYearPicker label="教材版次" value={draft.edition} onChange={edition=>patch({edition})} disabled={!draft.version}/>
        {error && (
          <p role="alert" className="config-error">
            {error}
          </p>
        )}
      </div>
    </MetisDialog>
  )
}
