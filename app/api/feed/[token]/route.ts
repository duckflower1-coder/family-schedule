import { getAll } from '@/lib/db'
import { fetchMemberItems } from '@/lib/ics'
import type { CalItem, FamilyEvent } from '@/lib/types'

export const dynamic = 'force-dynamic'

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
const ymd = (d: string) => d.replace(/-/g, '')
const hms = (t: string) => t.slice(0, 5).replace(':', '') + '00'

function addDay(d: string) {
  const x = new Date(`${d}T00:00:00Z`)
  x.setUTCDate(x.getUTCDate() + 1)
  return x.toISOString().slice(0, 10)
}

function vevent(uid: string, title: string, date: string, endDate: string, time: string | null, endTime: string | null, memo?: string | null) {
  const lines = ['BEGIN:VEVENT', `UID:${uid}@family-schedule`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`]
  if (time) {
    lines.push(`DTSTART;TZID=Asia/Seoul:${ymd(date)}T${hms(time)}`)
    lines.push(`DTEND;TZID=Asia/Seoul:${ymd(endDate)}T${hms(endTime && (endDate > date || endTime > time) ? endTime : time)}`)
  } else {
    lines.push(`DTSTART;VALUE=DATE:${ymd(date)}`)
    lines.push(`DTEND;VALUE=DATE:${ymd(addDay(endDate))}`)
  }
  lines.push(`SUMMARY:${esc(title)}`)
  if (memo) lines.push(`DESCRIPTION:${esc(memo)}`)
  lines.push('END:VEVENT')
  return lines.join('\r\n')
}

/**
 * 가족 일정 구독 주소.
 * /api/feed/<FEED_TOKEN>            → 가족 공용 일정 + 모든 구성원 캘린더
 * /api/feed/<FEED_TOKEN>?only=family → 사이트에서 직접 등록한 가족 일정만
 */
export async function GET(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params
  if (!process.env.FEED_TOKEN || token !== process.env.FEED_TOKEN) {
    return new Response('not found', { status: 404 })
  }
  const onlyFamily = new URL(req.url).searchParams.get('only') === 'family'
  const { members, events } = await getAll()
  const name = (id: string | null) => members.find((m) => m.id === id)?.name

  const out: string[] = events.map((e: FamilyEvent) => {
    const who = name(e.member_id)
    return vevent(
      `fam-${e.id}`,
      who ? `[${who}] ${e.title}` : e.title,
      e.start_date,
      e.end_date && e.end_date > e.start_date ? e.end_date : e.start_date,
      e.start_time,
      e.end_time,
      e.memo,
    )
  })

  if (!onlyFamily) {
    const from = new Date(Date.now() - 30 * 864e5)
    const to = new Date(Date.now() + 365 * 864e5)
    const lists = await Promise.all(members.map((m) => fetchMemberItems(m, from, to).catch(() => [] as CalItem[])))
    for (const i of lists.flat()) {
      out.push(vevent(`ext-${Buffer.from(i.key).toString('base64url').slice(0, 120)}`, `[${name(i.memberId)}] ${i.title}`, i.date, i.endDate, i.time, i.endTime))
    }
  }

  const body = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//family-schedule//KO',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:우리가족 일정',
    'X-WR-TIMEZONE:Asia/Seoul',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Seoul',
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0900',
    'TZOFFSETTO:+0900',
    'TZNAME:KST',
    'END:STANDARD',
    'END:VTIMEZONE',
    ...out,
    'END:VCALENDAR',
  ].join('\r\n')

  return new Response(body, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  })
}
