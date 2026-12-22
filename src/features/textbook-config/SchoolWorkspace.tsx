import { MetisButton } from '@yuanfudao/metis-web-component/dist/MetisButton'
import { MetisSelect } from '@yuanfudao/metis-web-component/dist/MetisSelect'
import { useState, type ReactNode } from 'react'
import { regions, schools } from './model'

export function SchoolWorkspace({
  children,
}: {
  children: (id: string) => ReactNode
}) {
  const [selected, setSelected] = useState<string>()
  const [active, setActive] = useState('')
  const school = schools.find((s) => s.id === active)
  return (
    <div className="school-workspace">
      {!active && (
        <header className="global-header">
          <div className="global-inner">
            <div className="brand">
              <b>飞象星球</b>
            </div>
          </div>
        </header>
      )}
      <section className="school-context panel">
        <label>学校</label>
        <MetisSelect
          aria-label="选择学校"
          showSearch
          allowClear
          optionFilterProp="label"
          placeholder="搜索学校名称或学校ID"
          value={selected}
          options={schools.map((s) => ({
            value: s.id,
            label: s.name + '（' + s.id + '）',
          }))}
          onChange={setSelected}
        />
        <MetisButton
          type="primary"
          disabled={!selected}
          onClick={() => setActive(selected!)}
        >
          查询
        </MetisButton>
        {school && (
          <span>
            {school.name} ·{' '}
            {regions.find((r) => r.id === school.regionId)?.name}
          </span>
        )}
      </section>
      {active ? (
        children(active)
      ) : (
        <section className="school-select-empty panel">
          <h2>请选择学校后查询教材配置</h2>
          <a href="#/">返回首页</a>
        </section>
      )}
    </div>
  )
}
