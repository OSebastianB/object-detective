const DISPLAY_NAMES: Readonly<Record<string, string>> = {
  tv: 'TV',
}

export function formatClassName(className: string): string {
  const special = DISPLAY_NAMES[className]
  if (special) return special
  return className
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export function formatScore(score: number): string {
  return `${Math.round(score * 100)}%`
}

export function formatTimestamp(iso: string, timeZone?: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  const options: Intl.DateTimeFormatOptions = {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }
  if (timeZone) options.timeZone = timeZone
  const parts = new Intl.DateTimeFormat('en-GB', options).formatToParts(date)
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? ''
  return `${value('day')} ${value('month')} ${value('year')}, ${value('hour')}:${value('minute')}`
}
