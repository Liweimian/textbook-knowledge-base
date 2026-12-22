const numbering = new Intl.NumberFormat('zh-CN-u-nu-hanidec', { useGrouping: false })

export function chineseOrdinal(value: number) {
  if (value < 10) return numbering.format(value)
  if (value >= 100) return String(value)
  const tens = Math.floor(value / 10)
  const units = value % 10
  return (tens > 1 ? numbering.format(tens) : '') + '十' + (units ? numbering.format(units) : '')
}

