import { NextResponse } from 'next/server'
import { deleteEvent, saveEvent } from '@/lib/db'

export async function POST(req: Request) {
  const body = await req.json()
  if (!body.title || !body.start_date) {
    return NextResponse.json({ error: '제목과 날짜를 입력해 주세요' }, { status: 400 })
  }
  const id = await saveEvent(body)
  return NextResponse.json({ id })
}

export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id 가 필요합니다' }, { status: 400 })
  await deleteEvent(id)
  return NextResponse.json({ ok: true })
}
