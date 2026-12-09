-- ============================================================
-- 미국연애 관리자 대시보드용 추가 SQL
-- Supabase → SQL Editor 에 통째로 붙여넣고 Run 하세요. 여러 번 실행해도 안전합니다.
--
-- 이 SQL 은 기존 applications 테이블의 "데이터를 지우거나 덮어쓰지 않아요."
--   - 기존 컬럼은 그대로 두고, 새 컬럼 3개만 "추가"합니다 (기존 행은 기본값이 들어가요).
--   - 새 테이블 2개(matches, admin_audit)를 만듭니다.
-- 신청자용 사이트(api/submit.js)는 수정할 필요가 없어요. 새 컬럼에 기본값이 있어서 그대로 동작합니다.
-- ============================================================

-- 1) applications 에 컬럼 추가 (이미 있으면 건너뜀)
alter table public.applications add column if not exists withdrawn text[] not null default '{}';        -- 동의를 철회한 항목 (sens, fin, match)
alter table public.applications add column if not exists delete_requested boolean not null default false; -- 신청자가 삭제를 요청함
alter table public.applications add column if not exists is_test boolean not null default false;          -- 테스트 데이터 표시 (통계·매칭에서 제외)

-- 2) 매칭(두 사람 짝) 테이블
create table if not exists public.matches (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  a_id        uuid not null references public.applications(id) on delete cascade,   -- 신청자를 삭제하면 관련 매칭도 같이 삭제
  b_id        uuid not null references public.applications(id) on delete cascade,
  score       int,                                    -- 후보로 정한 시점의 궁합 점수
  status      text not null default 'candidate',      -- candidate / approved / contacted / accepted / dating / closed / rejected
  note        text,                                   -- 운영자 메모
  forced      boolean not null default false,         -- 조건이 맞지 않는데 운영자가 직접 선택한 경우
  created_by  text,
  approved_by text,                                   -- 최종 승인한 운영자
  approved_at timestamptz,
  constraint matches_pair_order check (a_id < b_id),  -- (A,B) 와 (B,A) 가 중복되지 않게 항상 작은 ID 가 a_id
  constraint matches_pair_uniq unique (a_id, b_id)
);

-- 3) 감사 기록 (누가 언제 무엇을 했는지. 이름·연락처·답변은 기록하지 않아요)
create table if not exists public.admin_audit (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  admin_email text,
  action      text not null,
  target      text,
  detail      text
);

-- 4) 보안: RLS 켜기 + 일반 사용자(anon, authenticated)의 모든 권한 제거
--    정책을 만들지 않으므로 사이트 방문자는 읽기/쓰기/수정/삭제가 모두 불가능하고,
--    Vercel 서버 함수의 Secret Key 로만 접근됩니다.
alter table public.matches     enable row level security;
alter table public.admin_audit enable row level security;
revoke all on table public.matches     from anon, authenticated;
revoke all on table public.admin_audit from anon, authenticated;
alter table public.applications enable row level security;
revoke all on table public.applications from anon, authenticated;

-- (참고) 확인용: 아래를 실행해서 새 컬럼 3개가 보이면 성공이에요.
-- select column_name from information_schema.columns where table_name = 'applications' and column_name in ('withdrawn','delete_requested','is_test');
