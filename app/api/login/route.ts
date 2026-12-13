import { NextResponse } from 'next/server'
import { AUTH_COOKIE, authToken } from '@/lib/auth'

export async function POST(req: Request) {
  const { passcode } = await req.json().catch(() => ({ passcode: '' }))
  if (!process.env.FAMILY_PASSCODE || passcode !== process.env.FAMILY_PASSCODE) {
    return NextResponse.json({ error: '비밀번호가 맞지 않아요' }, { status: 401 })
  }
  const res = NextResponse.json({ ok: true })
  res.cookies.set(AUTH_COOKIE, await authToken(), {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  })
  return res
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true })
  res.cookies.delete(AUTH_COOKIE)
  return res
}
