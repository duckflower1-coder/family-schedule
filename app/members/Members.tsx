'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import type { Member } from '@/lib/types'

const COLORS = ['#4f7cff', '#ff6b6b', '#20c997', '#f59f00', '#9c36b5', '#1098ad', '#e64980', '#5c940d']

type Draft = { id?: string; name: string; color: string; ics_url: string; sort: number }

function CopyBox({ value }: { value: string }) {
  const [done, setDone] = useState(false)
  return (
    <div className="copy">
      <input readOnly value={value} onFocus={(e) => e.target.select()} />
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(value)
          setDone(true)
          setTimeout(() => setDone(false), 1500)
        }}
      >
        {done ? '복사됨' : '복사'}
      </button>
    </div>
  )
}

export default function Members({ feedUrl }: { feedUrl: string }) {
  const [members, setMembers] = useState<Member[]>([])
  const [draft, setDraft] = useState<Draft | null>(null)
  const [err, setErr] = useState('')

  async function load() {
    const res = await fetch('/api/members')
    if (res.status === 401) {
      location.href = '/login'
      return
    }
    setMembers((await res.json()).members ?? [])
  }
  useEffect(() => {
    load()
  }, [])

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!draft) return
    setErr('')
    const res = await fetch('/api/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft),
    })
    if (!res.ok) {
      setErr((await res.json()).error ?? '저장하지 못했어요')
      return
    }
    setDraft(null)
    load()
  }

  async function remove(id: string) {
    if (!confirm('이 구성원을 지울까요? (가족 일정은 남고, 연결된 캘린더만 빠집니다)')) return
    await fetch(`/api/members?id=${id}`, { method: 'DELETE' })
    setDraft(null)
    load()
  }

  async function logout() {
    await fetch('/api/login', { method: 'DELETE' })
    location.href = '/login'
  }

  return (
    <div className="wrap" style={{ maxWidth: 760 }}>
      <div className="top">
        <h1>⚙️ 가족·캘린더 연결</h1>
        <div className="nav">
          <Link href="/"><button>← 달력으로</button></Link>
          <button onClick={logout}>로그아웃</button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 12 }}>
        <div className="top" style={{ marginBottom: 4 }}>
          <strong>가족 구성원</strong>
          <button
            className="primary"
            onClick={() => setDraft({ name: '', color: COLORS[members.length % COLORS.length], ics_url: '', sort: members.length })}
          >
            + 구성원 추가
          </button>
        </div>

        {draft && (
          <form onSubmit={save} style={{ borderBottom: '1px solid var(--line)', paddingBottom: 12, marginBottom: 8 }}>
            <label>이름</label>
            <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="예: 아빠, 엄마, 지민" required autoFocus />
            <label>색깔</label>
            <div className="chips">
              {COLORS.map((c) => (
                <span
                  key={c}
                  className="chip"
                  style={{ outline: draft.color === c ? `2px solid ${c}` : 'none' }}
                  onClick={() => setDraft({ ...draft, color: c })}
                >
                  <span className="dot" style={{ background: c }} />
                </span>
              ))}
            </div>
            <label>개인 캘린더 주소 (iCal, 선택)</label>
            {draft.ics_url === 'connected' ? (
              <div className="row">
                <span className="muted" style={{ alignSelf: 'center' }}>📅 연결되어 있어요</span>
                <button type="button" onClick={() => setDraft({ ...draft, ics_url: '' })}>연결 해제 / 새 주소 입력</button>
              </div>
            ) : (
              <input
                value={draft.ics_url}
                onChange={(e) => setDraft({ ...draft, ics_url: e.target.value })}
                placeholder="https://calendar.google.com/calendar/ical/.../basic.ics"
              />
            )}
            {err && <p className="err">{err}</p>}
            <div className="row" style={{ marginTop: 10 }}>
              <button className="primary">저장</button>
              {draft.id && <button type="button" className="danger" onClick={() => remove(draft.id!)}>삭제</button>}
              <button type="button" onClick={() => setDraft(null)}>취소</button>
            </div>
          </form>
        )}

        {members.length === 0 ? (
          <p className="muted">아직 구성원이 없어요. 위 버튼으로 추가해 주세요.</p>
        ) : (
          <ul className="list">
            {members.map((m) => (
              <li key={m.id} onClick={() => setDraft({ id: m.id, name: m.name, color: m.color, ics_url: m.ics_url ?? '', sort: m.sort })} style={{ cursor: 'pointer' }}>
                <span className="dot" style={{ background: m.color, marginTop: 5 }} />
                <div className="grow">
                  <div>{m.name}</div>
                  <div className="meta">{m.ics_url ? '📅 개인 캘린더 연결됨' : '캘린더 미연결 (눌러서 연결)'}</div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card" style={{ marginBottom: 12 }}>
        <strong>① 내 구글 캘린더를 가족과 공유하기</strong>
        <ol className="help">
          <li>PC에서 <a href="https://calendar.google.com/calendar/r/settings" target="_blank" rel="noreferrer">구글 캘린더 설정</a>을 엽니다.</li>
          <li>왼쪽 <b>내 캘린더의 설정</b>에서 공유할 캘린더(보통 내 이름)를 누릅니다.</li>
          <li>아래쪽 <b>캘린더 통합</b> → <b>iCal 형식의 비공개 주소</b>를 복사합니다.</li>
          <li>위 구성원 목록에서 내 이름을 눌러 <b>개인 캘린더 주소</b>에 붙여넣고 저장합니다.</li>
        </ol>
        <p className="muted">
          아이폰(iCloud) 캘린더는 캘린더 앱에서 캘린더 옆 ⓘ → <b>공개 캘린더</b>를 켜고 나온 주소를, 네이버 캘린더는 <b>캘린더 관리 → 내보내기/구독 주소</b>를 넣으면 됩니다.
          비공개 주소는 이 사이트 서버에만 저장되고 화면에는 다시 보이지 않아요.
        </p>
      </div>

      <div className="card">
        <strong>② 가족 일정을 내 캘린더에서 보기 (구독)</strong>
        {feedUrl ? (
          <>
            <p className="muted" style={{ marginBottom: 6 }}>가족 모두의 일정 (공용 + 각자 캘린더)</p>
            <CopyBox value={feedUrl} />
            <p className="muted" style={{ margin: '10px 0 6px' }}>사이트에서 등록한 가족 공용 일정만</p>
            <CopyBox value={`${feedUrl}?only=family`} />
            <ol className="help">
              <li>구글 캘린더: 왼쪽 <b>다른 캘린더 +</b> → <b>URL로 추가</b> → 위 주소 붙여넣기</li>
              <li>아이폰: 설정 → 캘린더 → 계정 → 계정 추가 → 기타 → <b>구독 캘린더 추가</b></li>
            </ol>
            <p className="muted">구글 캘린더는 구독한 캘린더를 몇 시간마다 새로 고칩니다. 이 주소를 가진 사람은 일정을 볼 수 있으니 가족끼리만 나눠 주세요.</p>
          </>
        ) : (
          <p className="muted">FEED_TOKEN 환경변수를 설정하면 구독 주소가 나타납니다.</p>
        )}
      </div>
    </div>
  )
}
