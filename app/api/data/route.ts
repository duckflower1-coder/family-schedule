import { NextResponse } from 'next/server'
import { getAll } from '@/lib/db'
import { fetchMemberItems } from '@/lib/ics'
import type { CalItem, FamilyEvent } from '@/lib/types'

export const dynamic = 'force-dynamic'

function familyItem(e: FamilyEvent): CalItem {
  return {
    key: `family:${e.id}`,
    source: 'family',
    id: e.id,
    title: e.title,
    date: e.start_date,
    endDate: e.end_date && e.end_date > e.start_date ? e.end_date : e.start_date,
    time: e.start_time?.slice(0, 5) ?? null,
    endTime: e.end_time?.slice(0, 5) ?? null,
    memberId: e.member_id,
    memo: e.memo,
  }
}

export async function GET(req: Request) {
  const url = new URL(req.url)
  const from = url.searchParams.get('from') // YYYY-MM-DD
  const to = url.searchParams.get('to')
  if (!from || !to) return NextResponse.json({ error: 'from/to 가 필요합니다' }, { status: 400 })

  const { members, events } = await getAll()
  const fromD = new Date(`${from}T00:00:00+09:00`)
  const toD = new Date(`${to}T23:59:59+09:00`)

  const errors: string[] = []
  const external = await Promise.all(
    members.map((m) =>
      fetchMemberItems(m, fromD, toD).catch((err: Error) => {
        errors.push(err.message)
        return [] as CalItem[]
      }),
    ),
  )

  const items = [
    ...events.map(familyItem).filter((i) => i.endDate >= from && i.date <= to),
    ...external.flat().filter((i) => i.endDate >= from && i.date <= to),
  ].sort((a, b) => (a.date + (a.time ?? '')).localeCompare(b.date + (b.time ?? '')))

  // 캘린더 주소는 비밀이므로 화면에는 연결 여부만 보냄
  const safeMembers = members.map((m) => ({ ...m, ics_url: m.ics_url ? 'connected' : null }))
  return NextResponse.json({ members: safeMembers, items, errors })
}
