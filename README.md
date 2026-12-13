# 우리가족 일정

가족 구성원 각자의 캘린더(구글·아이클라우드·네이버 등)를 한 달력에 모아 보고,
가족 공용 일정을 함께 등록하는 사이트입니다. `main` 브랜치에 push 하면 Vercel이 자동으로 배포합니다.

## 기능
- **가족 비밀번호**로 들어가는 사이트 (`FAMILY_PASSCODE`)
- **구성원별 캘린더 연동**: 각자 구글 캘린더의 "iCal 형식의 비공개 주소"를 등록하면 그 사람 일정이 색깔별로 달력에 나타남 (반복 일정 포함, 5분마다 새로 고침)
- **가족 공용 일정**: 사이트에서 직접 추가/수정/삭제, 특정 구성원 지정 가능
- **구독 주소(ICS)**: `/api/feed/<FEED_TOKEN>` 를 각자 구글 캘린더에 "URL로 추가"하면 가족 모두의 일정이 내 캘린더에 보임

## 구조
- Next.js (App Router) + Vercel
- Supabase: `fs_members`, `fs_events` 테이블. 테이블은 직접 읽을 수 없고, 비밀값(`FS_API_SECRET`)을 확인하는 `fs_*` DB 함수로만 접근
- `lib/ics.ts`: iCal 주소를 읽어 서울 시간 기준으로 펼침 (node-ical)

## 환경변수 (Vercel → Settings → Environment Variables)
`.env.example` 참고: `SUPABASE_URL`, `SUPABASE_KEY`, `FS_API_SECRET`, `FAMILY_PASSCODE`, `FEED_TOKEN`

## 로컬 실행
```bash
npm install
cp .env.example .env.local   # 값 채우기
npm run dev
```

## 배포
Vercel 프로젝트 `family-schedule` 이 이 저장소에 연결되어 있습니다.
- `main` 에 push → 실제 사이트(production) 자동 배포
- 다른 브랜치 push / PR → 미리보기(preview) 주소 자동 생성
