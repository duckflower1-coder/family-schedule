export type Member = {
  id: string
  name: string
  color: string
  ics_url: string | null
  sort: number
}

export type FamilyEvent = {
  id: string
  title: string
  start_date: string // YYYY-MM-DD
  end_date: string | null
  start_time: string | null // HH:MM[:SS]
  end_time: string | null
  member_id: string | null
  memo: string | null
}

/** 화면에 그리는 통합 일정 (가족 공용 + 각자 캘린더에서 가져온 것) */
export type CalItem = {
  key: string
  source: 'family' | 'calendar'
  id?: string
  title: string
  date: string // YYYY-MM-DD (시작일, 서울 기준)
  endDate: string // YYYY-MM-DD (끝나는 날 포함)
  time: string | null // HH:MM
  endTime: string | null
  memberId: string | null
  memo?: string | null
}
