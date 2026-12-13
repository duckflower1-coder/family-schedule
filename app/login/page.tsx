'use client'
import { useState } from 'react'

export default function LoginPage() {
  const [passcode, setPasscode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErr('')
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
    })
    setBusy(false)
    if (res.ok) location.href = '/'
    else setErr((await res.json()).error ?? '로그인 실패')
  }

  return (
    <form className="card login" onSubmit={submit}>
      <h1 style={{ fontSize: 22 }}>👨‍👩‍👧‍👦 우리가족 일정</h1>
      <p className="muted">가족 비밀번호를 입력해 주세요</p>
      <input type="password" value={passcode} onChange={(e) => setPasscode(e.target.value)} autoFocus placeholder="비밀번호" />
      {err && <p className="err">{err}</p>}
      <button className="primary" style={{ width: '100%', marginTop: 12 }} disabled={busy || !passcode}>
        들어가기
      </button>
    </form>
  )
}
