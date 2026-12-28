# 멀티 캘린더

월간 캘린더를 메인 화면으로, 일정·습관·식단·회고를 탭으로 전환하며 기록하는 웹 캘린더입니다.
PC와 모바일 브라우저 모두에서 사용할 수 있습니다.

## 주요 기능

- **보기 전환**: 일간 / 주간 / 월간, 그리고 별도의 연표·통계 화면
- **탭(카테고리)**: 일정형(시간·기간), 체크형(습관), 기록형(식단·회고 등 메모)
  - 탭 이름·아이콘·형식·항목 편집, 순서 변경, 추가·삭제
- **일정별 색상**: 일정마다 색상을 따로 지정
- **연표·통계**: 핵심 지표, 1년 기록 한눈에 보기, 월별 추이, 습관 항목별 달성률, 연표
- **모바일**: 좌우 스와이프로 이동, 날짜를 누르면 아래에서 기록 시트가 열림

## 사용 방법

`index.html` 파일 하나로 동작합니다. 브라우저로 열거나, GitHub Pages 주소로 접속하면 됩니다.

## 데이터 저장

- **가족 캘린더 (Supabase 연결 시)**: 이름 + 숫자 4자리로 로그인하면 가족이 같은 기록을 함께 보고 씁니다.
  다른 기기에서 고친 내용도 바로 반영됩니다. 가족 자리는 기본 3명입니다.
- **이 기기에서만 쓰기**: 로그인하지 않으면 사용하는 브라우저(localStorage)에만 저장됩니다.

Supabase 설정: `supabase/schema.sql`을 SQL Editor에서 실행하고, 익명 로그인(Anonymous sign-ins)을 켠 뒤
`index.html`의 `SUPABASE_URL`, `SUPABASE_KEY`(공개용 publishable/anon 키)를 채웁니다.
이어서 `supabase/002`~`006` SQL 파일도 번호 순서대로 실행합니다. (006: 나만 보는 목표를 내 계정에 저장)

## 앞으로 확장할 기능

- 가족이 함께 쓰는 기록장(일기), 가계부, 식단표
- Supabase 연동(로그인, 기기 간 동기화)

## 독서 탭: 한국 책 검색 연결 (선택)

독서 탭의 '찾기'는 기본으로 해외 도서 목록(Google Books · Open Library)에서 찾습니다. 한국 책을 잘 찾으려면 카카오 책 검색을 연결하세요.
카카오 키는 `index.html`에 넣지 않고 Supabase 함수의 Secret에만 둡니다.

1. [Kakao Developers](https://developers.kakao.com)에서 애플리케이션을 만들고 **REST API 키**를 복사합니다.
2. Supabase 대시보드 → **Edge Functions** → **Secrets**에 `KAKAO_REST_KEY` = (REST API 키)를 추가합니다.
3. **Edge Functions** → **Deploy a new function** → **Via Editor**, 이름을 `book-search`로 하고
   `supabase/functions/book-search/index.ts` 내용을 붙여넣어 배포합니다.
4. 함수 설정에서 **Verify JWT (Enforce JWT verification)** 를 끕니다. (로그인 없이 앱에서 바로 부를 수 있게)

연결되면 앱이 자동으로 카카오 검색을 쓰고, 고른 책의 표지는 작게 줄여 기록과 함께 저장됩니다.

## 가계부: 연금저축 시세 연결 (선택)

지갑 관리 → 저축·투자 → 연금저축에 보유 종목(종목코드·수량·평균 단가)을 넣으면 평가금액과 수익률을 보여 줍니다.
현재가를 불러오려면 시세 함수를 한 번 배포하세요. (키는 필요 없어요)

1. Supabase 대시보드 → **Edge Functions** → **Deploy a new function** → **Via Editor**, 이름을 `quote`로 하고
   `supabase/functions/quote/index.ts` 내용을 붙여넣어 배포합니다.
2. 함수 설정에서 **Verify JWT (Enforce JWT verification)** 를 끕니다.

배포 전이거나 시세를 못 불러오면 종목마다 현재가를 직접 적을 수 있어요. 외화 모으기의 환율은 자동으로 불러옵니다.
