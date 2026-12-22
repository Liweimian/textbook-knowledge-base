import { MetisSelect } from '@yuanfudao/metis-web-component/dist/MetisSelect'
import { regions } from './model'

export const provinceId = '110000'
export const cityId = '110100'
export function isRegionInSelection(regionId: string, selection: string) {
  return (
    !selection ||
    regionId === selection ||
    ((selection === provinceId || selection === cityId) &&
      regions.some((r) => r.id === regionId))
  )
}
export function RegionSelector({
  value,
  onChange,
  disabled = false,
  allowParent = false,
}: {
  value: string
  onChange: (id: string) => void
  disabled?: boolean
  allowParent?: boolean
}) {
  const hasProvince = !!value
  const district = regions.some((r) => r.id === value) ? value : undefined
  return (
    <div className="region-selector">
      <MetisSelect
        showSearch
        optionFilterProp="label"
        aria-label="选择省份"
        value={hasProvince ? provinceId : undefined}
        placeholder="请选择省"
        allowClear
        disabled={disabled}
        options={[{ value: provinceId, label: '北京市（110000）' }]}
        onChange={(id) => onChange(id || '')}
      />
      <MetisSelect
        showSearch
        optionFilterProp="label"
        aria-label="选择城市"
        value={district}
        placeholder="请选择市"
        allowClear
        disabled={disabled || !hasProvince}
        options={regions.map((r) => ({
          value: r.id,
          label: r.name.replace('北京市', '').replace('（演示）', '') + '（' + r.id + '）',
        }))}
        onChange={(id) => onChange(id || provinceId)}
      />
      <MetisSelect
        aria-label="选择区县"
        value={undefined}
        placeholder={district ? '无下级地区' : '请选择区/县'}
        disabled
        options={[]}
      />
      {!allowParent && hasProvince && !district && (
        <span className="region-hint">请选择区/县</span>
      )}
    </div>
  )
}
