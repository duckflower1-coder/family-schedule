'use client'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CalItem, Member } from '@/lib/types'

const DOW = ['일', '월', '화', '수', '목', '금', '토']
const FAMILY_COLOR = '#8a8fa3'
const pad = (n: number) => String(n).padStart(2, '0')
const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

type Draft = {
  id?: string
  title: string
  start_date: string
  end_date: string
  start_time: string
  end_time: string
  member_id: string
  memo: string
}

const emptyDraft = (date: string): Draft => ({
  title: '', start_date: date, end_date: '', start_time: '', end_time: '', member_id: '', memo: '',
})

export default function Calendar() {
  const today = fmt(new Date())
  const [cursor, setCursor] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const [selected, setSelected] = useState(today)
  const [members, setMembers] = useState<Member[]>([])
  const [items, setItems] = useState<CalItem[]>([])
  const [errors, setErrors] = useState<string[]>([])
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)

  // 달력에 보이는 6주 범위
  const days = useMemo(() => {
    const start = new Date(cursor)
    start.setDate(1 - start.getDay())
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      return d
    })
  }, [cursor])

  const load = useCallback(async () => {
    setLoading(true)
    const from = fmt(days[0])
    const to = fmt(days[41])
    const res = await fetch(`/api/data?from=${from}&to=${to}`)
    if (res.status === 401) {
      location.href = '/login'
      return
    }
    const data = await res.json()
    setMembers(data.members ?? [])
    setItems(data.items ?? [])
    setErrors(data.errors ?? [])
    setLoading(false)
  }, [days])

  useEffect(() => {
    load()
  }, [load])

  const colorOf = (id: string | null) => members.find((m) => m.id === id)?.color ?? FAMILY_COLOR
  const nameOf = (id: string | null) => members.find((m) => m.id === id)?.name ?? '가족'
  const visible = items.filter((i) => !hidden.has(i.memberId ?? 'family'))
  const onDay = (d: string) => visible.filter((i) => i.date <= d && i.endDate >= d)

  function toggle(key: string) {
    setHidden((h) => {
      const n = new Set(h)
      if (n.has(key)) n.delete(key)
      else n.add(key)
      return n
    })
  }

  function move(delta: number) {
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() + delta, 1))
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!draft) return
    setSaving(true)
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft),
    })
    setSaving(false)
    if (!res.ok) {
      alert((await res.json()).error ?? '저장하지 못했어요')
      return
    }
    setDraft(null)
    load()
  }

  async function remove(id: string) {
    if (!confirm('이 일정을 지울까요?')) return
    await fetch(`/api/events?id=${id}`, { method: 'DELETE' })
    setDraft(null)
    load()
  }

  function edit(i: CalItem) {
    if (i.source !== 'family' || !i.id) return
    setDraft({
      id: i.id,
      title: i.title,
      start_date: i.date,
      end_date: i.endDate !== i.date ? i.endDate : '',
      start_time: i.time ?? '',
      end_time: i.endTime ?? '',
      member_id: i.memberId ?? '',
      memo: i.memo ?? '',
    })
  }

  const dayItems = onDay(selected)
  const [y, m, d] = selected.split('-').map(Number)
  const selDow = DOW[new Date(y, m - 1, d).getDay()]

  return (
    <div className="wrap">
      <div className="top">
        <h1>👨‍👩‍👧‍👦 우리가족 일정</h1>
        <div className="nav">
          <button onClick={() => move(-1)} aria-label="이전 달">‹</button>
          <strong>
            {cursor.getFullYear()}년 {cursor.getMonth() + 1}월
          </strong>
          <button onClick={() => move(1)} aria-label="다음 달">›</button>
          <button
            onClick={() => {
              const n = new Date()
              setCursor(new Date(n.getFullYear(), n.getMonth(), 1))
              setSelected(today)
            }}
          >
            오늘
          </button>
          <Link href="/members">
            <button>⚙️ 가족·캘린더 연결</button>
          </Link>
        </div>
      </div>

      <div className="chips">
        <span className={`chip ${hidden.has('family') ? 'off' : ''}`} onClick={() => toggle('family')}>
          <span className="dot" style={{ background: FAMILY_COLOR }} /> 가족 공용
        </span>
        {members.map((mb) => (
          <span key={mb.id} className={`chip ${hidden.has(mb.id) ? 'off' : ''}`} onClick={() => toggle(mb.id)}>
            <span className="dot" style={{ background: mb.color }} /> {mb.name}
            {mb.ics_url ? ' 📅' : ''}
          </span>
        ))}
        {loading && <span className="muted">불러오는 중…</span>}
      </div>
      {errors.map((er) => (
        <p key={er} className="err">⚠️ {er}</p>
      ))}
      {!loading && members.length === 0 && (
        <p className="muted">
          먼저 <Link href="/members">가족·캘린더 연결</Link>에서 가족 구성원을 추가해 주세요.
        </p>
      )}

      <div className="layout">
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="grid">
            {DOW.map((w, i) => (
              <div key={w} className={`dow ${i === 0 ? 'sun' : i === 6 ? 'sat' : ''}`}>{w}</div>
            ))}
            {days.map((day) => {
              const key = fmt(day)
              const list = onDay(key)
              const cls = [
                'day',
                day.getMonth() !== cursor.getMonth() && 'other',
                key === today && 'today',
                key === selected && 'sel',
                day.getDay() === 0 && 'sun',
                day.getDay() === 6 && 'sat',
              ].filter(Boolean).join(' ')
              return (
                <div key={key} className={cls} onClick={() => setSelected(key)}>
                  <span className="num">{day.getDate()}</span>
                  {list.slice(0, 3).map((i) => (
                    <div key={i.key} className="ev" style={{ background: colorOf(i.memberId) }} title={i.title}>
                      {i.time ? `${i.time} ` : ''}{i.title}
                    </div>
                  ))}
                  {list.length > 3 && <div className="more">+{list.length - 3}개 더</div>}
                </div>
              )
            })}
          </div>
        </div>

        <div className="card">
          <div className="top" style={{ marginBottom: 4 }}>
            <strong>{m}월 {d}일 ({selDow})</strong>
            <button className="primary" onClick={() => setDraft(emptyDraft(selected))}>+ 일정 추가</button>
          </div>

          {draft && (
            <form onSubmit={save} style={{ borderBottom: '1px solid var(--line)', paddingBottom: 12, marginBottom: 8 }}>
              <label>제목</label>
              <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} required autoFocus />
              <label>누구 일정인가요?</label>
              <select value={draft.member_id} onChange={(e) => setDraft({ ...draft, member_id: e.target.value })}>
                <option value="">가족 모두</option>
                {members.map((mb) => (
                  <option key={mb.id} value={mb.id}>{mb.name}</option>
                ))}
              </select>
              <div className="row">
                <div>
                  <label>시작일</label>
                  <input type="date" value={draft.start_date} onChange={(e) => setDraft({ ...draft, start_date: e.target.value })} required />
                </div>
                <div>
                  <label>종료일 (선택)</label>
                  <input type="date" value={draft.end_date} onChange={(e) => setDraft({ ...draft, end_date: e.target.value })} />
                </div>
              </div>
              <div className="row">
                <div>
                  <label>시작 시간 (선택)</label>
                  <input type="time" value={draft.start_time} onChange={(e) => setDraft({ ...draft, start_time: e.target.value })} />
                </div>
                <div>
                  <label>종료 시간 (선택)</label>
                  <input type="time" value={draft.end_time} onChange={(e) => setDraft({ ...draft, end_time: e.target.value })} />
                </div>
              </div>
              <label>메모</label>
              <textarea rows={2} value={draft.memo} onChange={(e) => setDraft({ ...draft, memo: e.target.value })} />
              <div className="row" style={{ marginTop: 10 }}>
                <button className="primary" disabled={saving}>{draft.id ? '수정' : '저장'}</button>
                {draft.id && <button type="button" className="danger" onClick={() => remove(draft.id!)}>삭제</button>}
                <button type="button" onClick={() => setDraft(null)}>취소</button>
              </div>
            </form>
          )}

          {dayItems.length === 0 ? (
            <p className="muted">일정이 없어요.</p>
          ) : (
            <ul className="list">
              {dayItems.map((i) => (
                <li key={i.key} onClick={() => edit(i)} style={{ cursor: i.source === 'family' ? 'pointer' : 'default' }}>
                  <span className="dot" style={{ background: colorOf(i.memberId), marginTop: 5 }} />
                  <div className="grow">
                    <div>{i.title}</div>
                    <div className="meta">
                      {nameOf(i.memberId)} · {i.time ? `${i.time}${i.endTime ? `~${i.endTime}` : ''}` : '종일'}
                      {i.endDate !== i.date ? ` · ${i.date.slice(5)}~${i.endDate.slice(5)}` : ''}
                      {i.source === 'calendar' ? ' · 개인 캘린더' : ' · 가족 일정 (눌러서 수정)'}
                    </div>
                    {i.memo && <div className="meta">{i.memo}</div>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
