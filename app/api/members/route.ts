import { NextResponse } from 'next/server'
import { deleteMember, getAll, saveMember } from '@/lib/db'
import { normalizeIcsUrl } from '@/lib/ics'

export async function POST(req: Request) {
  const body = await req.json()
  if (!body.name) return NextResponse.json({ error: '이름을 입력해 주세요' }, { status: 400 })
  // 'connected' 는 화면에서 보낸 자리표시자: 기존 주소 유지
  if (body.ics_url === 'connected' && body.id) {
    const { members } = await getAll()
    body.ics_url = members.find((m) => m.id === body.id)?.ics_url ?? null
  } else if (body.ics_url) {
    body.ics_url = normalizeIcsUrl(body.ics_url)
    if (!/^https:\/\//i.test(body.ics_url)) {
      return NextResponse.json({ error: '캘린더 주소는 https:// 로 시작해야 해요' }, { status: 400 })
    }
  }
  const id = await saveMember(body)
  return NextResponse.json({ id })
}

export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id 가 필요합니다' }, { status: 400 })
  await deleteMember(id)
  return NextResponse.json({ ok: true })
}

export async function GET() {
  const { members } = await getAll()
  return NextResponse.json({ members: members.map((m) => ({ ...m, ics_url: m.ics_url ? 'connected' : null })) })
}
