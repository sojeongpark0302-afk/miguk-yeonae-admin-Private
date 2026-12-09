# 미국연애 운영자 대시보드 — 설정 가이드 (초보자용)

신청자 사이트는 **전혀 바꾸지 않습니다.** 같은 Supabase 를 쓰되, GitHub 저장소와 Vercel 프로젝트는 **새로** 만듭니다.
기존 신청자 데이터는 SQL 로 삭제·덮어쓰지 않아요 (컬럼 3개 추가 + 새 표 2개만 만듭니다).

## 0. 준비물
- 운영자 이메일 (예: me@gmail.com) — 로그인에 쓸 계정
- 기존 Supabase 프로젝트, GitHub, Vercel 계정

## 1. Supabase 에 표 추가하기 (SQL)
1. Supabase 대시보드 → 왼쪽 **SQL Editor** → **New query**
2. 이 폴더의 `supabase_admin.sql` 내용을 전부 복사해 붙여넣고 **Run**
3. "Success" 가 나오면 끝. (여러 번 실행해도 안전합니다)

## 2. 운영자 로그인 계정 만들기 (Supabase Auth)
1. 왼쪽 **Authentication → Sign In / Providers** (또는 Settings) → **Allow new users to sign up** 을 **끄기(OFF)** → Save. (아무나 가입 못 하게)
2. **Authentication → Users → Add user → Create new user**
   - Email: 운영자 이메일 / Password: 길고 어려운 비밀번호
   - **Auto Confirm User** 체크 (이메일 인증 완료 상태로 생성)
3. (권장) 같은 Auth 설정에서 MFA(2단계 인증)와 비밀번호 강도 설정을 켜 두세요.
4. 키 확인: **Project Settings → API Keys**
   - **Publishable key (anon)** → 아래 `SUPABASE_ANON_KEY`
   - **Secret key** → 기존 신청자 사이트에 넣은 것과 같은 값 (절대 남에게 보여주거나 채팅에 붙이지 마세요)

## 3. GitHub 에 새 저장소 만들기
1. GitHub → **New repository** → 이름 `miguk-yeonae-admin`, **Private** → Create
2. **uploading an existing file** 클릭 → 압축을 푼 폴더 안의 **파일과 폴더를 모두** 끌어다 놓기
   - 폴더 구조가 이렇게 보여야 합니다: `index.html, admin.css, admin.js, questions.js, engine.js, logo.png, favicon.png, vercel.json, package.json, api/login.js, api/admin.js, api/_lib/common.js`
   - `api` 폴더 안 `_lib` 폴더까지 올라갔는지 꼭 확인 (폴더째 드래그하면 됩니다)
   - `supabase_admin.sql`, 이 가이드는 올려도 안 올려도 됩니다
3. **Commit changes**

## 4. Vercel 에 새 프로젝트로 배포
1. Vercel → **Add New → Project** → `miguk-yeonae-admin` 선택 → Import
2. **Environment Variables** 에 4개 입력:
| 이름 | 값 |
|---|---|
| `SUPABASE_URL` | 신청자 사이트와 같은 주소 (`https://….supabase.co`) |
| `SUPABASE_SECRET_KEY` | 신청자 사이트와 같은 Secret key |
| `SUPABASE_ANON_KEY` | Publishable(anon) key |
| `ADMIN_EMAILS` | 운영자 이메일 (여러 명이면 쉼표로 구분) |
3. **Deploy**. 환경변수를 나중에 바꾸면 **Redeploy** 해야 반영됩니다.
4. 주소(예: `xxx.vercel.app`)로 접속 → 운영자 계정으로 로그인

> `ADMIN_EMAILS` 가 비어 있으면 **모두 거부**됩니다(안전한 기본값). 주소를 알아도 로그인 + 허용 목록 두 가지를 모두 통과해야 데이터를 볼 수 있어요.

## 5. 질문지/알고리즘 동기화 (중요)
`questions.js`, `engine.js` 는 신청자 사이트 파일의 **복사본**입니다. 신청자 사이트에서 질문이나 알고리즘을 바꾸면 같은 파일을 관리자 저장소에도 덮어써 주세요. (다르면 답변 표시·점수가 어긋날 수 있어요)

## 6. 실제 데이터로 확인하는 방법
1. 로그인 → 대시보드 숫자가 Supabase **Table Editor → applications** 행 수와 맞는지 비교
2. 신청자 사이트에서 테스트 신청을 하나 제출 → 관리자 **신청자 관리**에 나타나는지, 상세에서 질문/답변이 문장으로 보이는지 확인 → 상세에서 **테스트 데이터로 표시** 체크
3. 상태 변경·메모 저장 후 새로고침해도 유지되는지
4. **매칭** 메뉴에서 신청자 선택 → TOP 5 가 나오는지 (신청자가 2명 이상, 서로 성별 선호가 맞아야 해요)
5. 동의 철회 체크 → 매칭 근거에서 해당 정보가 빠지는지

## 7. 보안 확인 방법
- 로그아웃 상태 또는 시크릿 창에서 `https://내주소/api/admin` 에 접속 → 데이터 없이 `unauthorized` 류 오류만 나와야 함
- 운영자 목록에 없는 계정을 Supabase 에서 하나 만들어 로그인 → 거부되어야 함
- 브라우저 개발자도구(F12) → Network/Application 에서 Secret key 가 어디에도 없는지 확인 (로그인 토큰만 sessionStorage 에 1시간 저장)
- Vercel → Logs 에 이름·연락처가 찍히지 않는지 확인

## 8. 개인정보 운영 팁
- **개인정보·보관** 메뉴: 보관 만료/30일 내 만료/삭제 요청/동의 철회 목록. 만료된 신청서는 `DELETE` 입력 후 일괄 삭제
- 내보내기는 기본적으로 연락처·생년월일·답변을 **빼고** 만들어요. 쓰고 나면 파일을 지우세요
- **활동 기록**에는 누가 언제 무엇을 했는지만 남고 개인정보는 남지 않아요

## 9. 테스트 현황 — 솔직한 구분
**가짜 Supabase(자체 제작 모의 서버)로 검증됨 ✅**
- 서버 API 테스트 29개 통과: 로그인 거부/성공, 토큰 없음·가짜·비운영자·미인증 거부, `ADMIN_EMAILS` 비면 전부 거부, 목록에 연락처·IP·답변 없음, 입력값 검증, 삭제(확인 필수)·연쇄 삭제, 만료 일괄 삭제, 매칭 TOP5(가상회원·테스트·중지·동의철회 제외), 동의 철회 반영, 승인 기록, CSV 수식 주입 방지, 감사기록에 개인정보 없음
- 브라우저(PC·모바일 390px) 화면 흐름: 로그인 실패/성공, 대시보드, 검색/필터, 상세 저장, 매칭 근거·비교, 진행현황, 개인정보, 활동기록, 화면 넘침 없음, 콘솔 오류 없음

**실제 Supabase 로는 테스트하지 못함 ⚠️ (배포 후 6번 확인 필요)**
- 실제 Supabase Auth 로그인/토큰 확인 응답 형식
- PostgREST 의 JSON 경로 선택(`answers->>30`) — 실패하면 자동으로 대체 방식 사용하도록 만들어 두었음
- `or=(…)` 필터, 페이지 나눠 읽기, `in.(…)` 필터
- 실제 RLS(행 보안) 동작 — Secret key 서버 접근은 RLS 를 우회하므로 정상일 것으로 예상
- Vercel 에서 `require('../questions.js')` 번들링, 한글 폰트(CDN) 로딩
- 많은 신청자(수백 명 이상)에서의 속도
문제가 생기면 Vercel → Deployments → Functions 로그의 오류 문구를 알려 주세요.
