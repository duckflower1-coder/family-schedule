import ical, { type VEvent } from 'node-ical'
import type { CalItem, Member } from './types'

const TZ = 'Asia/Seoul'

const pad = (n: number) => String(n).padStart(2, '0')

/** 시간이 있는 일정: 서울 시간으로 날짜/시각 */
function seoulParts(d: Date) {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(d)
  const g = (t: string) => f.find((p) => p.type === t)?.value ?? '00'
  return { date: `${g('year')}-${g('month')}-${g('day')}`, time: `${g('hour')}:${g('minute')}` }
}

/** 종일 일정: node-ical 은 서버 로컬 자정으로 만들어 주므로 로컬 값 그대로 사용 */
function localDate(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function text(v: unknown): string {
  if (v == null) return '(제목 없음)'
  if (typeof v === 'string') return v
  if (typeof v === 'object' && 'val' in (v as object)) return String((v as { val: unknown }).val)
  return String(v)
}

/** 구글 캘린더 등에서 복사한 주소를 정리 (webcal:// → https://) */
export function normalizeIcsUrl(url: string) {
  return url.trim().replace(/^webcal:\/\//i, 'https://')
}

export async function fetchMemberItems(member: Member, from: Date, to: Date): Promise<CalItem[]> {
  if (!member.ics_url) return []
  const res = await fetch(normalizeIcsUrl(member.ics_url), { next: { revalidate: 300 } })
  if (!res.ok) throw new Error(`${member.name}: 캘린더를 불러오지 못했습니다 (${res.status})`)
  const data = ical.sync.parseICS(await res.text())
  const items: CalItem[] = []
  for (const comp of Object.values(data)) {
    if (!comp || comp.type !== 'VEVENT') continue
    const ev = comp as VEvent
    if (ev.status === 'CANCELLED') continue
    let instances
    try {
      instances = ical.expandRecurringEvent(ev, { from, to, expandOngoing: true })
    } catch {
      continue
    }
    for (const inst of instances) {
      const start = inst.start as Date
      const end = (inst.end as Date) ?? start
      let date: string, endDate: string, time: string | null, endTime: string | null
      if (inst.isFullDay) {
        date = localDate(start)
        const e = new Date(end.getTime())
        if (e.getTime() > start.getTime()) e.setDate(e.getDate() - 1) // DTEND 는 다음날(미포함)
        endDate = localDate(e)
        time = endTime = null
      } else {
        const s = seoulParts(start)
        const e = seoulParts(end)
        date = s.date
        time = s.time
        endDate = e.date < s.date ? s.date : e.date
        endTime = e.time
        if (e.time === '00:00' && e.date > s.date) {
          // 자정에 끝나는 일정은 전날까지로 표시
          const d = new Date(end.getTime() - 60_000)
          endDate = seoulParts(d).date
        }
      }
      items.push({
        key: `${member.id}:${ev.uid}:${start.getTime()}`,
        source: 'calendar',
        title: text(inst.summary),
        date,
        endDate,
        time,
        endTime,
        memberId: member.id,
      })
    }
  }
  return items
}
