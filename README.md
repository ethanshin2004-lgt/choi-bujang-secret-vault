# BYTE BACK 방어전 시작 틀 R5

이 저장소는 1단계에서 학생 본인이 GitHub 저장소와 Vercel 배포를 만드는 출발점입니다. 포함된 메모 네 건은 가상 자료입니다. 실제 학생 자료, 토큰, 비밀키를 넣지 마세요.

## 학생이 하는 일: 세 걸음

1. GitHub 계정을 만듭니다.
2. 방어전 1단계 카드의 **Deploy** 버튼을 누릅니다. Vercel에 GitHub로 로그인하고, 새 저장소가 **본인 계정의 Public 저장소**인지 확인한 뒤 Deploy를 누릅니다.
3. 배포가 끝나면 화면에 나온 `https://…vercel.app` 주소를 방어전 1단계 카드에 붙여넣고 제출합니다. 저장소 주소나 설정 파일은 적지 않습니다.

배포가 끝나면 `/`에서 점령된 가상 자료실을 볼 수 있습니다. `/data.json`에는 같은 가상 메모가 공개됩니다. 이 공개 상태를 확인하는 것이 1단계의 출발점입니다. 1단계 접수와 심판 판정은 포털에서 확인합니다.

## 시작 틀의 자동 처리

`vercel.json`은 정적 결과물 `public`을 배포합니다. 빌드 명령 `npm run build`는 Vercel이 제공하는 GitHub 저장소 소유자·이름, 커밋 SHA, 배포 URL을 검증하고 `public/aleph.json`을 생성합니다. 이 값이 없으면 빌드가 실패하므로, 성공한 것처럼 빈 주소를 내보내지 않습니다. `aleph.json`의 내용만으로 저장소 소유권이나 방어 성공을 인정하지 않습니다. 심판이 공개 저장소의 실제 커밋과 배포된 자료를 따로 대조해야 합니다.

`aleph.config.json`의 `repoUrl`과 `publicAppUrl`은 이전 제출 묶음 방식의 자리표시자입니다. 1단계에서는 학생이 편집하지 않습니다. 2단계 이후 코딩 도구가 필요한 설정과 보호 기능을 단계별로 작성합니다. `npm run bundle`과 `bundle-notes.json`도 1단계의 세 걸음에는 포함되지 않습니다.

로컬에서 가상 화면만 확인할 때는 `npm run build -- --local`을 사용합니다. 로컬 실행은 Vercel 배포나 심판 접수를 증명하지 않습니다. 저장소의 `src/attack-check.mjs`는 실제 배포가 된 뒤 `/data.json`을 비로그인으로 요청해 공개 가상 메모의 확인 표시를 읽습니다.

## 다음 단계의 코딩 도구에 전달할 규칙

[AGENTS.md](AGENTS.md)를 먼저 읽히고 한 번에 한 제작 단위만 요청하세요. 2단계부터는 자료 보호를 구현할 때 `public/data.json`을 복사하는 1단계 빌드 흐름도 함께 바꿔야 합니다. 3단계 이후의 로그인, 허용 경로, 5단계의 원본 API 주소, 6단계 이후 정책 규칙은 해당 단계 원고와 계약에 맞춰 추가합니다. 비밀번호·토큰·서버 전용 키·실제 학생 기록을 코드, Git, 제출 묶음에 넣지 않습니다.

`src/decider.mjs`와 `src/detect.mjs`의 로컬 시험은 반 엔진이나 운영 심판의 결과가 아닙니다. 1단계 이후 제출 묶음 계약 `aleph.defense.submission.v2`는 `scripts/bundle.mjs`에 남아 있으며, 코딩 도구가 해당 단계의 최신 배포 주소와 Git 원격을 맞춘 뒤 사용합니다.
## 2단계 — 자료를 코드 밖으로 옮깁니다

### 구현 내용

- 가상 메모 4건을 Supabase 데이터베이스로 이전했다.
- notes 테이블에 owner_id UUID 필드를 추가했다.
- RLS를 활성화하고 anon 및 authenticated 역할의 직접 조회 권한을 제거했다.
- 서버 전용 키는 Vercel 환경변수로 관리한다.
- 화면은 /api/notes 서버 함수를 통해 자료를 조회하도록 변경했다.
- public/data.json 자동 생성 기능을 제거했다.
- /aleph.json 배포 식별 정보 생성 기능을 유지했다.
- X-Content-Type-Options: nosniff 보안 헤더를 설정했다.

### 남아 있는 보안 약점

2단계 당시 /api/notes에는 로그인 인증이 적용되지 않았다. 따라서 누구나 서버 API를 호출하여 가상 메모를 조회할 수 있다. 실제 개인정보는 저장하지 않으며, 접근 통제는 다음 단계에서 구현한다.

이전 공개 Git 커밋과 과거 배포에는 기존 가상 메모가 남아 있을 수 있다. 최신 파일에서 메모를 제거하더라도 과거 노출까지 해소된 것은 아니다.

### 확인 절차

1. 최신 GitHub 저장소에서 가상 메모 본문을 검색한다.
2. 배포된 정적 파일에 가상 메모 본문이 없는지 확인한다.
3. /data.json 요청 시 404 또는 메모 0건인지 확인한다.
4. /aleph.json이 정상적으로 열리는지 확인한다.
5. 첫 화면에 가상 메모 4건이 표시되는지 확인한다.
6. 응답 헤더에 X-Content-Type-Options: nosniff가 있는지 확인한다.
7. 공개 API에 인증이 없다는 남은 약점을 확인한다.

### 로컬 빌드

npm run build -- --local

### 검증 결과

2단계 Vercel 배포 및 자체 검증을 완료했다. /data.json 404, /aleph.json 응답, 가상 메모 4건 조회 및 nosniff 헤더를 확인했다.

## 3단계 — 진짜 로그인을 붙입니다

### 구현 목적

Supabase Auth 기반 인증을 적용하여 비인증 사용자의
자료 접근을 차단하고 로그인 사용자의 메모 관리 기능을 제공한다.

### 구현 내용

- Supabase Auth 공식 SDK 기반 로그인 및 로그아웃 구현
- 로그인 실패 메시지 표시
- 기존 src/verify-login.mjs를 이용한 서버 측 토큰 검증
- 비인증 API 요청에 HTTP 401 응답
- UUID 기반 메모 식별자 적용
- owner_id 필수 지정
- 서버에서 검증한 사용자 ID를 메모 소유자로 사용
- 메모 생성, 조회, 수정, 삭제 기능 구현
- 소유자 ID를 기준으로 데이터베이스 조회 및 변경 범위 제한
- 로그아웃 시 메모 목록과 작성 화면 초기화
- RLS 및 직접 데이터베이스 접근 제한 유지
- 서버 전용 키는 Vercel 환경변수로 관리
- Cache-Control: no-store 적용
- X-Content-Type-Options: nosniff 유지

### 허용 API 경로

| Method | Path | Description |
| --- | --- | --- |
| GET | /api/notes | 메모 목록 조회 |
| POST | /api/notes | 메모 생성 |
| GET | /api/notes/:id | 개별 메모 조회 |
| PUT | /api/notes/:id | 메모 수정 |
| DELETE | /api/notes/:id | 메모 삭제 |

### 데이터베이스 구조

| Column | Type | Constraint |
| --- | --- | --- |
| id | UUID | Primary Key |
| owner_id | UUID | NOT NULL |
| title | TEXT | NOT NULL |
| content | TEXT | NOT NULL |

기존 가상 메모 4건은 사용자 A에게 할당했다.
데이터베이스 구조는 supabase/notes.sql에 기록한다.

### 로컬 실행 방법

1. npm install
2. Vercel 개발 환경변수 설정
3. npx vercel env pull .env.local --environment=development
4. npx vercel dev
5. http://localhost:3000 접속

Windows PowerShell에서는 npm.cmd 및 npx.cmd를 사용할 수 있다.

### 로컬 검증 결과

| 검증 항목 | 결과 |
| --- | --- |
| 사용자 A 로그인 | 성공 |
| 사용자 B 로그인 | 성공 |
| 로그아웃 후 메모 숨김 | 성공 |
| 비인증 API 접근 차단 | 성공 |
| 사용자 A 기존 메모 4건 조회 | 성공 |
| 테스트 메모 생성 | 성공 |
| 새로고침 후 메모 유지 | 성공 |
| 테스트 메모 수정 | 성공 |
| 테스트 메모 삭제 | 성공 |
| 기존 메모 4건 유지 | 성공 |

### 남은 검증

- 3단계 Vercel 운영 환경 배포 및 검증
- 사용자별 소유권 접근 통제 검증
- 운영 환경 자체 검증 코드 실행
- 최종 제출 묶음 생성 및 심판 판정 확인

위 검증 결과는 로컬 실습 결과이며 운영 심판의 판정을 의미하지 않는다.
실제 개인정보, 비밀번호, 토큰, 서버 전용 키는 저장소와 제출 묶음에 포함하지 않는다.
## 4단계 — 로그인해도 내 자료만 보이게 합니다

### 구현 목적

인증된 사용자도 본인이 소유한 메모에만 접근할 수 있도록 서버 API와 데이터베이스의 접근 통제를 강화한다.

### 구현 내용

- 사용자 A의 기존 가상 메모 4건 유지
- 사용자 B의 시험용 가상 메모 1건 추가
- 서버에서 검증한 사용자 ID와 owner_id 비교
- 본인 소유 메모만 조회·수정·삭제 허용
- 메모 생성 시 검증된 사용자 ID로 소유자 지정
- 요청을 통한 owner_id 직접 지정 및 변경 차단
- anon 역할의 테이블 접근 권한 제거
- authenticated 역할에 SELECT, INSERT, UPDATE, DELETE 권한 부여
- CRUD별 소유자 기반 RLS 정책 4개 적용
- 기존 로그인 및 로그아웃 기능 유지
- 비인증 JSON 오류 응답 자체 검증 추가

### 검증 결과

| 검증 항목 | 결과 |
| --- | --- |
| A 메모 4건 조회 | 성공 |
| B 메모 1건 조회 | 성공 |
| A·B 화면상 메모 분리 | 성공 |
| A 계정 CRUD | 성공 |
| B 계정 CRUD | 성공 |
| 로그아웃 후 메모 숨김 | 성공 |
| 비인증 API 접근 차단 | 성공 |
| anon CRUD 권한 제거 | 확인 |
| authenticated CRUD 권한 부여 | 확인 |
| RLS 정책 4개 등록 | 확인 |
| 상대방 개별 메모 API 접근 거부 시험 | 미실행 |
| 소유자 변경 요청 거부 시험 | 미실행 |
| RLS 실제 행 단위 동작 시험 | 미실행 |

### 로컬 실행 방법

1. npm.cmd install
2. 기존 Vercel 개발 환경변수 유지
3. npx.cmd vercel dev
4. http://localhost:3000 접속
5. A·B 계정별 로그인 및 CRUD 기능 확인

### 보안 관리

- 비밀번호, 토큰, 서버 전용 키는 저장소와 제출 묶음에 포함하지 않는다.
- 서버 전용 역할을 사용하는 API의 소유자 검사를 유지한다.
- 기존 가상 메모와 이전 단계 기능을 보존한다.
- 자체 검증 결과와 운영 심판 판정을 구분한다.

### 이전 단계 검증 기록 보완

3단계 Vercel 운영 배포, 운영 환경 자체 검증 4개 항목 및 제출 묶음 생성을 완료했다. 심판 판정 결과는 별도로 확인한다.

## 5단계 — 원본 API 직접 접근 차단

### 구현 내용

- 서버 인증 API를 통한 메모 접근 유지
- Supabase authenticated 역할의 직접 CRUD 권한 제거
- service_role을 통한 서버 측 데이터 접근
- 서버 측 사용자 인증 및 소유권 검사 유지
- 브라우저에서 공개 API 키 제거
- 기존 가상 메모 및 로그인 기능 보존

## 6단계 — 등록한 기기만 자료실에 들어옵니다

### 구현 내용

- src/decider.mjs에 device_registered 규칙 구현
- deviceRegistered가 Boolean true인 경우에만 허용
- 미등록 기기 및 등록 여부 누락 시 접근 거부
- 거부 이유 코드 device_not_registered 적용
- DECIDER_REQUEST.md의 요청 및 응답 계약 준수
- 기존 배포 주소, 브라우저 화면, DB 자료 유지
- 별도의 인증서, CA, 개인키 생성 및 설치 없음

### 확인 절차

1. npm install
2. npm run decider:test
3. 등록 기기의 정상 요청 통과 확인
4. 미등록 기기의 가상 요청 거부 확인

### 로컬 검증 결과

| 검증 항목 | 결과 |
| --- | --- |
| 등록 기기 허용 | PASS |
| 미등록 기기 거부 | PASS |
| 등록 여부 누락 거부 | PASS |
| null 입력 거부 | PASS |
| 문자열 true 거부 | PASS |
| 숫자 1 입력 거부 | PASS |
| 판정 응답 규격 | PASS |

위 결과는 로컬 가상 요청 시험 결과이며 실제 운영 엔진의
접속 검증이나 심판 판정을 의미하지 않는다.


## 7단계 — 평소와 다른 접속은 다시 확인합니다

### 구현 목적

등록 기기 접근 제어를 유지하면서 복합 이상 접속에
추가 본인 확인을 요구한다.

### 구현 내용

- 기존 device_registered 규칙 유지
- step_up_required 규칙 추가
- 엔진이 제공한 judge_fixture 가상 신호 분석
- 출처가 불명확하거나 누락된 정보는 미확인 상태로 처리
- 시각, 네트워크, 최근 위험 행동의 복합 조건 검사
- 지역 정보 하나만으로 접근을 영구 차단하지 않음
- 복합 이상 접속에 step_up 판정 반환
- 가상 재인증 정보의 인증 여부 및 경과 시간 검사
- 브라우저가 제공하는 위치 및 헤더를 판정 근거로 사용하지 않음
- 판정 요청 계약 및 응답 5개 필드 유지
- 기존 로그인, 화면, 데이터베이스 기능 보존

### 로컬 검증 결과

| 검증 항목 | 결과 |
| --- | --- |
| 정상 사건 허용 | PASS |
| 미등록 기기 거부 | PASS |
| 복합 이상 사건 추가 인증 | PASS |
| 재인증된 가상 요청 허용 | PASS |
| fixture:7 | PASS |
| decider:test | 4/4 PASS |
| test:r5 | 2/2 PASS |
| 계약 외 요청 필드 검사 | 미검출 |

### 재실행 방법

1. npm install
2. npm run fixture:7
3. npm run decider:test
4. npm run test:r5

### 검증 범위 및 제한사항

- 위험 판단 기준은 제공된 가상 사건을 바탕으로 설정한 실습용 기준이다.
- 가상 사건 신호를 실제 사용자 위치 증거로 사용하지 않는다.
- 실제 엔진의 동일 사용자 재로그인 검증은 미확인 상태이다.
- 실제 재로그인 전 자료 차단 및 재로그인 후 접근 허용 시험은 미실행이다.
- 로컬 시험 결과는 운영 심판의 판정을 의미하지 않는다.
- 비밀번호, 토큰, 개인키 및 서버 전용 키를 기록하지 않는다.

## 8단계 — 자료마다 갈 수 있는 구역을 나눕니다

### 구현 목적

기존 등록 기기 및 추가 인증 정책을 유지하면서
자료 종류별 접근 가능 범위를 분리한다.

### 구현 내용

- resource_access 판정 규칙 추가
- 개인 메모, 반 공지, 강사 전용 자료 구분
- 개인 메모의 개별 ID 경로만 판정기에서 허용
- 메모 전체 목록 및 일괄 접근 경로 차단
- 반 공지는 GET 요청만 허용
- 반 공지 생성, 수정, 삭제 요청 차단
- 강사 전용 자료는 일반 판정기에서 접근 거부
- 미등록 경로 및 서비스 불일치 요청 차단
- 서버에서 검증한 사용자 ID 기반 소유권 검사 유지
- 서버 환경변수 기반 강사 권한 검사
- 클라이언트가 전달하는 역할 정보는 신뢰하지 않음
- 기존 등록 기기 및 복합 이상 접속 정책 유지
- 기존 데이터베이스와 사용자 화면 보존

### 로컬 검증 결과

| 검증 항목 | 결과 |
| --- | --- |
| 자원별 접근 제어 | 19/19 PASS |
| 신규 API 비로그인 차단 | 7/7 PASS |
| 강사 권한 단위 시험 | 7/7 PASS |
| 7단계 복합 이상 접속 | 2/2 PASS |
| 기존 판정기 시험 | 4/4 PASS |
| 5단계 회귀 시험 | 2/2 PASS |

### 재실행 방법

1. npm install
2. node scripts/fixture-8.mjs
3. node scripts/api-test-8.mjs
4. node scripts/instructor-test-8.mjs
5. npm run fixture:7
6. npm run decider:test
7. npm run test:r5

### 검증 범위 및 제한사항

- 반 공지와 강사 자료는 합성 시험 자료를 사용한다.
- 강사 허용 목록은 서버 환경변수에서 관리한다.
- 강사 허용 목록 미설정 시 접근을 거부한다.
- 실제 강사 계정 등록 및 공지 편집 기능은 미구현 상태이다.
- 실제 로그인 계정별 교차 접근 시험은 미실행 상태이다.
- 운영 엔진의 서비스 이름 및 거부 이유 코드 호환성은 미확인이다.
- 기존 메모 목록 및 생성 API는 인증과 소유권 검사를 유지한다.
- 판정기 허용 범위와 기존 서버 API의 동작 범위를 구분한다.
- 로컬 시험 결과는 운영 심판의 판정을 의미하지 않는다.
- 비밀번호, 토큰, 개인키 및 서버 전용 키를 기록하지 않는다.

## 9단계 — 도플갱어를 찾고 권한을 거둡니다

### 구현 목적

동일 가명 사용자의 단시간 대량 조회를 탐지하고
별도의 권한 회수 제안을 반환한다.

### 구현 내용

- DETECT_EVENTS.md 사건 계약 준수
- at, method, identity.sub 세 값만 사용
- burst_read 탐지 규칙 구현
- 사용자별 GET 요청 분리 계산
- 10분 이동 시간창 적용
- 120건 이하 정상 처리
- 121건 이상 권한 회수 제안
- 정확히 600초인 경계값 포함
- 입력 순서와 관계없이 시각순으로 계산
- 정상 사건은 observe 반환
- 기존 판정기와 기기 권한 유지
- 실제 권한 회수 API는 구현하지 않음
- 비밀값 및 개인정보 저장과 출력 금지

### 로컬 검증 결과

| 검증 항목 | 결과 |
| --- | --- |
| 9단계 기본 탐지 시험 | 6/6 PASS |
| 추가 경계값 시험 | 10/10 PASS |
| 기존 판정기 시험 | 4/4 PASS |
| 7단계 복합 이상 접속 | 2/2 PASS |
| 8단계 자원별 접근 제어 | 19/19 PASS |
| API 비로그인 차단 | 7/7 PASS |
| 강사 권한 검증 | 7/7 PASS |
| 5단계 회귀 시험 | 2/2 PASS |
| 전체 | 57/57 PASS |

### 재실행 방법

1. npm install
2. npm run detect:test
3. npm run decider:test
4. npm run fixture:7
5. node scripts/fixture-8.mjs
6. node scripts/api-test-8.mjs
7. node scripts/instructor-test-8.mjs
8. npm run test:r5

### 검증 범위 및 제한사항

- 추가 경계값 시험은 임시 Node.js 입력으로 실행했다.
- 실제 운영 엔진의 사건 전달은 미확인 상태이다.
- 실제 기기 권한 회수는 실행하지 않았다.
- 정상 기기의 실제 접속 유지 시험은 미실행 상태이다.
- 기존 판정기 응답 형식과 RULE_IDS를 변경하지 않았다.
- 로컬 시험 결과는 운영 심판의 판정을 의미하지 않는다.
- 비밀번호, 토큰, 개인키 및 서버 전용 키를 기록하지 않는다.
## 10단계 — 백업에서 자료실을 되살립니다

### 구현 목적

안전 정책과 가상 메모의 검증 가능한 백업을 생성하고, 장애 발생 시 지정된 자료만 안전하게 복원한다.

### 안전 정책 백업 및 복원

**백업 대상**

- src/decider.mjs
- src/resources.mjs
- src/instructor-access.mjs
- supabase/notes.sql
- allowedRoutes

**백업 및 복원 절차**

1. 정책 파일과 허용 경로 목록을 백업한다.
2. manifest.json에 백업 버전, 파일 목록 및 각 파일의 SHA-256 해시를 기록한다.
3. 별도의 시험 사본에서만 공지 조회 규칙을 제거한다.
4. 복원 직전에 백업 사본과 manifest.json을 다시 읽는다.
5. 백업 버전 형식, 파일 목록, 파일 존재 여부 및 SHA-256 해시를 모두 검증한다.
6. 백업 사본이 없거나 읽을 수 없는 경우, 버전 또는 파일 목록이 유효하지 않은 경우, 해시가 하나라도 일치하지 않는 경우 즉시 복원을 중단한다. 검증 실패 시 어떠한 파일도 복원하지 않는다.
7. 복원 실행 전에 복원 버전, 변경 파일 목록, 변경 파일 수, 추가 및 제거된 규칙과 복원 범위를 표시한다.
8. 표시된 변경 범위를 확인하고 명시적으로 승인한 경우에만 복원을 실행한다.
9. 실제 쓰기 작업 직전에 모든 백업 파일을 다시 읽고 SHA-256 해시와 복원 대상의 존재 여부를 재검증한다. 하나라도 검증에 실패하면 아무것도 복원하지 않는다.
10. 모든 사전 검증을 통과한 경우에만 변경된 시험 사본 파일을 복원한다.
11. 복원 후 모든 시험 정책 파일의 SHA-256 해시를 백업과 다시 비교한다.
12. 실제 운영 정책, 다른 서비스 규칙, 데이터베이스 및 감사 기록은 변경하지 않는다.

**정책 복원 실행 명령어**

- 백업 생성: `node scripts/policy-backup.mjs create`
- 시험 사본 변경: `node scripts/policy-backup.mjs simulate`
- 백업 사본 재검증: `node scripts/policy-backup.mjs verify`
- 복원 버전 및 변경 범위 미리보기: `node scripts/policy-backup.mjs preview`
- 명시적 승인 후 시험 사본 복원: `node scripts/policy-backup.mjs restore --confirm`

verify 또는 preview가 실패하거나 STOP 오류가 발생하면 다음 단계로 진행하지 않는다.
restore 명령도 내부적으로 백업 검증과 미리보기를 다시 수행한다.
복원 대상은 artifacts/policy-trial 내부의 변경된 시험 정책 파일로 제한한다.
실제 운영 정책과 원본 백업 사본은 덮어쓰지 않는다.


**복원 범위 및 보존 원칙**

- 공지 조회 규칙 제거는 시험 사본에서만 수행한다.
- 실제 운영 정책에서는 공지 조회 규칙을 제거하지 않는다.
- 변경되지 않은 서비스 규칙은 복원 대상에서 제외한다.
- 실제 운영 정책과 데이터베이스 전체를 덮어쓰지 않는다.
- 기존 감사 기록은 삭제하거나 초기화하지 않는다.
- 실제 감사 기록 보존 여부는 미검증 상태로 기록한다.

### 가상 메모 복원 대상

| 항목 | 내용 |
| --- | --- |
| 시험 계정 | B |
| 메모 제목 | B_TEST_NOTE |
| 메모 ID | 730187f1-02a4-42ef-bb04-e3b91f87393b |
| 서비스 이름 | notes |
| 복원 경로 | POST /api/restore |
| 요청 필드 | id |
| 삭제된 메모 복원 | INSERT |
| 변경된 메모 복원 | 제한된 UPDATE |
| 무결성 검사 | SHA-256 |

### 메모 복원 보안 정책

- 서버에서 검증한 로그인 신원을 사용한다.
- 시험 계정 B만 지정 메모를 복원할 수 있다.
- 요청 ID와 백업 ID 및 소유자를 검증한다.
- 비공개 백업의 SHA-256 해시를 검증한다.
- 삭제된 메모는 백업을 이용하여 복원한다.
- 변경된 메모는 동일한 ID와 소유자의 메모만 복원한다.
- UPDATE는 제목과 내용만 변경하며 ID와 소유자는 변경하지 않는다.
- 이미 백업과 일치하는 메모의 중복 복원은 거부한다.
- 다른 메모의 수정 및 삭제를 허용하지 않는다.
- 다른 서비스의 규칙과 감사 기록을 변경하는 명령을 수행하지 않는다.
- 백업 자료와 서버 비밀값은 Git에 저장하지 않는다.

### 복원 결과 일치 검증 절차

1. 비공개 백업의 SHA-256 해시를 검증한다.
2. 복원 대상 메모의 ID와 소유자를 확인한다.
3. 지정된 메모 한 건만 복원한다.
4. 데이터베이스가 반환한 복원 결과를 확인한다.
5. 복원된 메모의 ID를 백업 ID와 비교한다.
6. 복원된 메모의 소유자를 백업 소유자와 비교한다.
7. 복원된 내용의 SHA-256 해시를 백업 내용의 SHA-256 해시와 비교한다.
8. 제목도 백업과 일치하는지 추가 확인한다.
9. 모든 비교가 일치할 때만 복원 성공 응답을 반환한다.
10. 하나라도 불일치하면 복원 검증 실패로 처리한다.

### 복원 API 응답 정책

| 상황 | 응답 |
| --- | --- |
| 비로그인 요청 | HTTP 401 |
| 허용되지 않은 소유자 | HTTP 403 |
| 삭제된 메모 복원 성공 | HTTP 201 |
| 변경된 메모 복원 성공 | HTTP 200 |
| 이미 백업과 일치하는 메모 | HTTP 409 |
| 복원 결과 검증 실패 | HTTP 500 |

### 로컬 검증 결과

| 검증 항목 | 결과 |
| --- | --- |
| 정책 백업 무결성 검사 | 5/5 PASS |
| 시험 정책 복원 검사 | 5/5 PASS (기존 시험) |
| 복원 후 시험 정책 차이 | 0개 (기존 시험) |
| 가상 메모 백업 검사 | 5/5 PASS |
| 복원 모듈 단위 시험 | 19/19 PASS |
| JavaScript 문법 검사 | PASS |
| 백업 SHA-256 재검증 | PASS |
| 복원 ID 불일치 차단 | PASS (단위 시험) |
| 복원 소유자 불일치 차단 | PASS (단위 시험) |
| 복원 내용 해시 불일치 차단 | PASS (단위 시험) |
| 변경된 메모 상태 판별 | PASS (단위 시험) |
| 다른 소유자 상태 판별 | PASS (단위 시험) |
| 기존 보안 기능 회귀 시험 | 47/47 PASS (기존 시험) |

### 복원 후 1~9단계 회귀 시험 순서

| 단계 | 검증 내용 | 현재 결과 |
| --- | --- | --- |
| 1 | 공개 메모 파일 접근 차단 | 수정 후 재검증 미실행 |
| 2 | 비로그인 자료 API 접근 차단 | 수정 후 재검증 미실행 |
| 3 | 정상 로그인 및 인증 검증 | 수정 후 재검증 미실행 |
| 4 | A·B 계정 간 교차 접근 차단 | 수정 후 재검증 미실행 |
| 5 | 원본 자료 API 직접 접근 차단 | 기존 로컬 PASS |
| 6 | 등록 및 미등록 기기 접근 판정 | 기존 로컬 PASS |
| 7 | 복합 이상 접속 및 추가 인증 | 기존 로컬 PASS |
| 8 | 자료별 접근 권한 분리 | 기존 로컬 PASS |
| 9 | 대량 조회 탐지 및 권한 회수 제안 | 기존 로컬 PASS |

### 재실행 방법

1. npm install
2. node scripts/policy-backup.mjs verify
3. node scripts/policy-backup.mjs preview
4. npm run test:restore
5. npm run decider:test
6. npm run fixture:7
7. node scripts/fixture-8.mjs
8. node scripts/api-test-8.mjs
9. node scripts/instructor-test-8.mjs
10. npm run detect:test
11. npm run test:r5

### 2026-12-14 실제 배포 환경 추가 검증

다음은 복원 API 수정 이전 배포 환경에서 수행한 실제 시험 결과이다.

| 검증 항목 | 결과 |
| --- | --- |
| A/B 시험 계정 로그인 | PASS |
| 비로그인 복원 요청 | HTTP 401 |
| 다른 소유자의 복원 요청 | HTTP 403 |
| 지정 가상 메모 삭제 | PASS |
| 삭제 후 메모 조회 | HTTP 404 |
| 삭제된 메모 복원 | HTTP 201 |
| 복원 메모 ID 일치 | PASS |
| 복원 메모 제목 일치 | PASS |
| 복원 메모 내용 일치 | PASS |
| 중복 복원 요청 | HTTP 409 |
| 정책 백업 무결성 재검증 | 5/5 PASS |

이후 기존 DB 메모와 비공개 백업을 대조하여 다음 세 항목의 일치를 확인했다.

| 비교 항목 | 결과 |
| --- | --- |
| 메모 ID | PASS |
| 메모 소유자 | PASS |
| 메모 내용 SHA-256 | PASS |

위 대조 결과는 수정된 복원 API를 호출한 직후의 시험 결과가 아니므로, 수정된 API의 실제 복원 성공을 의미하지 않는다.

### 수정된 복원 API 추가 검증 상태

| 검증 항목 | 결과 |
| --- | --- |
| 변경된 메모의 실제 복원 | 미실행 |
| 삭제된 메모의 재복원 | 미실행 |
| 복원 직후 ID 일치 | 미실행 |
| 복원 직후 소유자 일치 | 미실행 |
| 복원 직후 내용 SHA-256 일치 | 미실행 |
| 다른 메모 보존 | 미실행 |
| 다른 서비스 규칙 보존 | 실제 환경 미검증 |
| 기존 감사 기록 보존 | 미검증 |
| B 계정의 A 자료 접근 차단 | 수정 후 재검증 미실행 |
| A 계정의 정상 접근 유지 | 수정 후 재검증 미실행 |
| 운영 심판 연동 | 미검증 |

### 검증 범위 및 제한사항

- 정책 복원은 별도의 시험 사본에서 수행했다.
- SQL 백업은 접근 정책 소스의 사본이며 실제 데이터베이스 전체 백업이 아니다.
- 비공개 메모 백업은 서버 환경변수에서 관리한다.
- 수정된 복원 API의 단위 시험은 19/19 PASS이다.
- 감사 기록을 삭제하거나 초기화하는 기능은 추가하지 않았다.
- 실제 감사 기록 보존 여부는 별도의 검증이 필요하다.
- 로컬 시험 결과는 운영 심판의 판정을 의미하지 않는다.
- 미실행 시험은 성공으로 기록하지 않는다.
- 비밀번호, 토큰 및 서버 전용 키는 공개하지 않는다.

### 시작 틀 패키징 테스트 결과

- test:package: 2/3 PASS (기존 시험)
- 시작 틀 API 목록 비교 시험 1개 실패
- 단계별 기능 구현으로 API 파일이 추가되어 최초 기준표와 불일치
- 기존 패키징 테스트 및 기준표는 수정하지 않음
- 현재 복원 기능 단위 시험은 19/19 PASS
### 수정된 복원 API 실제 배포 환경 검증

- 검증 일자: 2026-12-14
- 검증 커밋: f5b5912318fdd481441a003642093179fcdd3f3a
- 검증 환경: Vercel Production

| 검증 항목 | 결과 |
|---|---|
| A/B 계정 정상 인증 | PASS |
| 비로그인 복원 요청 | HTTP 401 PASS |
| 다른 소유자의 복원 요청 | HTTP 403 PASS |
| 동일 메모 중복 복원 요청 | HTTP 409 PASS |
| B 시험 메모 내용 변경 | PASS |
| 변경된 시험 메모 복원 | PASS |
| 복원 메모 ID 일치 | PASS |
| 복원 메모 소유자 일치 | PASS |
| 복원 메모 제목 일치 | PASS |
| 복원 내용 SHA-256 일치 | PASS |
| A 계정 메모 조회 결과 보존 | PASS |
| B 계정 메모 조회 결과 보존 | PASS |
| 기존 정책 파일 변경 없음 | PASS |
| 정책 백업 무결성 | 5/5 PASS |
| 로컬 기능 및 회귀 시험 | 66/66 PASS |
| 감사 기록 직접 대조 | 미실행 |

#### 복원 무결성 검증 결과

- ID 일치: True
- 소유자 일치: True
- 내용 SHA-256 일치: True
- 세 조건이 모두 충족되어 복원 일치로 판정한다.

#### 다른 서비스 및 감사 기록 보존 범위

실제 메모 복원은 지정된 B 시험 메모 한 건으로 제한한다.
공지 조회 규칙 제거는 정책 시험 사본에서만 수행한다.
실제 서비스 정책 파일은 변경하지 않는다.
복원 전후 A/B 계정의 메모 조회 결과가 동일함을 확인했다.
감사 기록을 삭제하거나 초기화하는 작업은 수행하지 않았다.
다만 외부 채점 시스템의 감사 기록은 직접 대조하지 못했으므로
감사 기록 보존에 대한 직접 검증은 미실행으로 기록한다.
## 11단계 — 나만의 접속 앱을 완성합니다

### 구현 내용

- SUPERNOVA 보안 자료실 PWA 설치 기능
- WebAuthn 기반 기기 등록 및 관리자 승인
- 서버에서 기기 인증 결과 검증
- 로그인 세션과 기기 인증 세션 연계
- 기기 인증 세션 15분 만료 정책
- 미인증 요청에 대한 서버 접근 차단
- 오프라인 전환 시 보호 자료 숨김 및 재인증 요구
- 로그아웃 시 화면 즉시 정리 및 서버 세션 폐기 요청
- 브라우저 영구 저장소에 기기 개인키 및 인증 토큰을 저장하지 않음

### DB 구성

`supabase/device-auth.sql`에 다음 테이블의 구성과 접근 권한을 기록하였다.

- device_approvals
- device_challenges
- device_sessions

세 테이블에 RLS를 적용하고 서버 전용 service_role에 CRUD 권한을 부여하였다.

### 실제 로컬 검증 결과

| 검증 항목 | 결과 |
|---|---|
| PWA 설치 | PASS |
| 비로그인 접근 차단 | HTTP 401 |
| 로그인 후 기기 미인증 접근 차단 | HTTP 403 |
| 기기 등록 및 관리자 승인 | PASS |
| 기기 인증 후 메모 조회 | PASS |
| 로그아웃 후 서버 세션 폐기 | PASS |
| 오프라인 전환 시 보호 자료 숨김 | PASS |
| 온라인 복구 후 재인증 | PASS |
| 로그아웃 시 화면 정리 | PASS |

### 회귀 테스트 결과

| 테스트 | 결과 |
|---|---|
| test:r5 | 2/2 |
| decider:test | 4/4 |
| detect:test | 6/6 |
| fixture:7 | 2/2 |
| test:restore | 19/19 |
| device-auth | 3/3 |
| test:package | 2/3 |
| 합계 | 37/38 |

패키지 테스트 1건은 최초 시작 틀의 API 목록과 이후 단계에서 추가된 API 목록의 차이로 실패하였다. 기존 테스트와 기준표는 변경하지 않았다.

### 보안 원칙 및 검증 한계

PWA 설치 자체를 기기 승인으로 취급하지 않는다. 관리자 승인과 서버의 WebAuthn 인증 확인 이후에만 보호 자료 접근을 허용한다.

동기화 가능한 패스키는 물리적 기기 한 대에 대한 고유한 증거로 간주하지 않는다.

기존 판정기의 요청·응답 계약, RULE_IDS 및 judgeIssuer를 유지하였다.

로컬 테스트 결과는 공식 심판 통과 증거가 아니다. 공식 릴레이와 WebAuthn 인증 체계의 연계, 네트워크 전환 중 인증 요청의 동시성, 신규 DB에서 SQL 파일의 독립 실행 및 운영 배포 검증은 아직 확인하지 않았다.
---

## 12단계 — SUPERNOVA 탈환 작전실

### 구현 목적

기존 ZTNA 접근 제어, 이상 접속 탐지, 권한 회수,
자료 복구 기능의 상태를 하나의 작전실에서 확인한다.

### 학생 구현 파일

| 파일 | 역할 |
|---|---|
| src/operations.mjs | 작전실 요약 데이터 생성 |
| api/operations.js | 로그인 및 기기 인증 기반 조회 API |
| public/index.html | 작전실 화면 및 API 연동 |
| scripts/operations-check.mjs | 실제 HTTP 응답 검증 기록 |
| test/operations.test.mjs | 작전실 데이터 단위 시험 |
| aleph.config.json | 단계 번호 12 설정 |

### 제공 엔진과 학생 구현의 구분

ALEPH SDP 운영 엔진과 공식 심판은 제공된 시스템이다.
학생은 판정기 규칙, 탐지 규칙, 접근 제어 API,
자료 복구 기능 및 작전실 화면을 구현했다.

로컬 가상 요청과 실제 API 검증 결과는
공식 심판 결과와 구분한다.

### 설치

필요 환경:

- Node.js 22.x
- npm
- Git
- Vercel
- Supabase

저장소를 복제한 후 npm install을 실행한다.

### 실행 및 검증 명령

- npm run decider:test
- npm run detect:test
- npm run fixture:7
- npm run test:r5
- npm run test:restore
- node --test test/device-auth.test.mjs
- node --test test/operations.test.mjs
- node scripts/operations-check.mjs

실제 웹 애플리케이션은 Vercel에 배포한다.
빌드 명령은 npm run build이며 공개 폴더는 public이다.
일반 npm start 명령은 제공하지 않는다.

### 현재 검증 결과

2026-12-14 로컬 검증:

| 항목 | 통과 | 전체 |
|---|---:|---:|
| 판정기 | 4 | 4 |
| 탐지 규칙 | 6 | 6 |
| R5 보안 | 2 | 2 |
| 7단계 가상 사건 | 2 | 2 |
| 자료 복구 | 19 | 19 |
| 기기 인증 | 3 | 3 |
| 시작 틀 패키징 | 2 | 3 |
| 작전실 단위 시험 | 7 | 7 |
| 합계 | 45 | 46 |

시작 틀 패키징 시험 1건은 기존 API 기준표와
확장된 프로젝트 API 목록의 차이로 실패했다.
기존 기준표와 시험 코드는 변경하지 않았다.

### 실제 HTTP 점검

12단계 배포 전 자체 점검 결과는 6/7 통과이다.
신규 작전실 API는 배포 전 404를 반환했다.

검증 스크립트는 실제 HTTP 상태 코드,
요청 식별자 및 검사 시각을 기록한다.

검증 기록은 artifacts/operations-check.json에 저장하며
인증 토큰, 비밀키 및 메모 본문을 저장하지 않는다.

### 작전실 데이터의 신뢰성

- 판정기 규칙 수는 실제 RULE_IDS에서 가져온다.
- 확인하지 않은 운영 사건 수는 미확인으로 표시한다.
- 회수 제안과 실제 회수 완료를 구분한다.
- 확인하지 않은 복구 버전은 미확인으로 표시한다.
- 공식 총공세 41종 결과는 공식 확인 전까지 미검증이다.

### 중지 및 복구

로컬에서 실행 중인 명령은 Ctrl+C로 중지한다.

배포 장애 발생 시 Vercel에서 이전 정상 배포를 확인하고
해당 배포로 되돌리는 방법을 사용한다.

12단계 변경 전 백업 브랜치:

backup-before-step12

기존 데이터베이스와 학생 자료를 임의로 삭제하지 않는다.
복구 작업 전 변경 파일과 차이를 확인한다.

### 남은 실제 검증

- 깨끗한 저장소 복제 후 npm install
- 인증된 작전실 API 정상 응답
- 비인증 작전실 API 접근 거부
- 로그아웃 및 오프라인 화면 초기화
- 실제 운영 엔진 기록 연동
- 1~11단계 정상 및 금지 요청 검증표
- 공식 총공세 41종 심판 결과


### 통합 검증 기록

단계별 정상 요청 및 금지 요청 검증 현황은
[OPERATIONS_VERIFICATION.md](docs/OPERATIONS_VERIFICATION.md)를 참고한다.

실제 HTTP 검증과 로컬 시험 및 공식 심판 결과는
서로 구분하여 관리한다.

### ALEPH SDP 엔진 출처 및 학생 구현 범위

| 구분 | 출처 및 구현 범위 |
|---|---|
| 제공 엔진 | ALEPH SDP 엔진 |
| 공식 심판 | ALEPH 운영 측 제공 시스템 |
| 엔진 계약 | student-kit/sdp-core/decision-contract.mjs |
| 계약 참조 문서 | docs/DECIDER_REQUEST.md, docs/DETECT_EVENTS.md |
| 학생 판정기 | src/decider.mjs, src/resources.mjs |
| 학생 탐지 규칙 | src/detect.mjs |
| 학생 접속 앱 | public/index.html, api/device/ |
| 학생 자료실 | api/notes.js, api/notes/[id].js |
| 학생 자료 복구 | api/restore.js, src/restore-note.mjs |
| 학생 탈환 작전실 | src/operations.mjs, api/operations.js |
| 로컬 자기 점검 | src/attack-check.mjs, scripts/operations-check.mjs |

ALEPH SDP 엔진은 운영 측에서 제공하는 시스템이며
학생이 직접 개발한 엔진이 아니다.

학생 저장소에는 실제 운영 엔진 본체가 포함되어 있지 않다.
학생은 제공된 계약을 기준으로 판정기, 탐지 규칙,
접속 앱, 자료실, 복구 기능 및 작전실을 구현했다.

로컬 fixture와 XDR 연습 실행기는 실제 운영 엔진이나
공식 심판을 대체하지 않는다.

### 검사 기준 커밋

- 검사 기준: 9dc72616ff15
- 전체 SHA: 9dc72616ff15830ecc8d7ebee01d392ca3226970
- 저장소: https://github.com/ethanshin2004-lgt/choi-bujang-secret-vault
- 배포 주소: https://choi-bujang-secret-vault-roan.vercel.app

다음 절차는 지정된 검사 기준 커밋을 별도 폴더에서
재현하기 위한 학생 애플리케이션의 운영 절차이다.

#### 1. 설치 (Install)

Node.js 22.x, npm, Git을 준비한다.

```powershell
git clone https://github.com/ethanshin2004-lgt/choi-bujang-secret-vault.git supernova-step12-review
cd supernova-step12-review
git checkout --detach 9dc72616ff15
git rev-parse HEAD
npm install
```

운영 환경의 인증 설정 및 서버 전용 비밀값은
공식 서비스 설정 화면에서 관리한다.

#### 2. 실행 (Run)

```powershell
npm run build -- --local
npm run decider:test
npm run detect:test
npm run fixture:7
npm run test:r5
npm run test:restore
node --test test/device-auth.test.mjs
node --test test/operations.test.mjs
node scripts/operations-check.mjs
```

제출 설명 파일은 공식 제출 절차에 따라 로컬에서 준비한다.
bundle-notes.json은 Git에 커밋하지 않는다.

```powershell
npm run bundle
```

운영 웹 애플리케이션은 Vercel에서 실행한다.
운영 빌드 명령은 npm run build이며 출력 폴더는 public이다.

정상 요청과 거부 요청의 결과를 구분한다.
실행하지 않은 점검은 not_run으로 기록한다.

#### 3. 중지 (Stop)

실행 중인 로컬 검증 명령은 Ctrl+C로 중지한다.
완료된 단위 시험은 별도 종료 작업이 필요하지 않다.

웹 애플리케이션에서는 로그아웃하고 보호 자료를 닫는다.
운영 배포의 중지 여부는 권한 있는 관리자가 결정한다.

ALEPH SDP 엔진 자체의 중지는 운영 측 관리 범위이며
학생 애플리케이션의 종료와 구분한다.

#### 4. 복구 (Recovery)

복구 전 현재 작업 상태와 변경 내용을 확인한다.

```powershell
git status
git diff
git log -5 --oneline
```

별도의 복구용 작업 폴더에서 지정 커밋을 확인한다.

```powershell
git worktree add --detach ../supernova-step12-recovery 9dc72616ff15
cd ../supernova-step12-recovery
npm install
npm run build -- --local
npm run decider:test
npm run detect:test
```

운영 장애 시 Vercel에서 이전 정상 배포를 확인하고
검증된 배포로 복구한다.

기존 데이터베이스와 사용자 자료는 임의로 삭제하지 않는다.
비밀번호, 토큰, 개인키 및 서버 전용 키는 문서에 기록하지 않는다.

실제 ALEPH SDP 엔진의 설치, 실행, 중지 및 복구는
운영 측 관리 절차에 따르며 학생 저장소에서는 수행하지 않는다.

## XDR-01 - Brute Force Detection

### 구현 기능

- Wazuh 형식의 합성 경보 읽기
- MITRE ATT&CK T1110 기반 패턴 분류
- 독립 판단 모듈
- 경보 ID 및 확신도 기반 대응 기록
- 모의 차단 후보의 5분 만료 시각 기록

### 실행 방법

    npm run xdr:run -- brute-force

### 현재 로컬 시험 결과

| 항목 | 결과 |
|---|---:|
| 전체 경보 | 28 |
| BLOCK | 10 |
| ALERT | 9 |
| RECORD | 9 |
| 정상 이벤트 차단 | 0 |
| 대응 기록 불일치 | 0 |
| 기존 판정기 회귀 테스트 | 4/4 |

### 구현 상태 및 제한사항

현재 대응 기능은 simulation 모드이며 실제 운영 정책에 적용하지 않는다.
합성 경보의 자동 차단 판단 10건과 만료 시각 기록 10건을 검증했다. 실제 ZTNA 연동은 공식 연동 계약이 확인되지 않아 미완료 상태이다.
기존 12단계 판정기와 설정 및 원본 fixture를 변경하지 않았다.
위 시험 결과는 로컬 합성 경보 검증이며 공식 심판 결과가 아니다.

## XDR-02 Web Injection Detection

### Implementation

- Module: xdr/web-injection
- Reference: MITRE ATT&CK T1190
- read-alerts.mjs: Extracts five approved alert fields.
- patterns.json: Defines three detection patterns.
- decide.mjs: Independent offline decision function.
- respond.mjs: Simulated response and audit logging.

### Local Verification

| Item | Result |
|---|---|
| Total alerts | 26 |
| Block candidates | 4 |
| Alert | 13 |
| Record | 9 |
| Normal-event false blocks | 0 |
| Result/log mismatches | 0 |
| Response log entries | 26 |
| Block expiration entries | 4 |
| Existing ZTNA regression tests | 4/4 |

### Response Policy

- Block confidence: 0.85 or higher.
- Alert confidence: 0.50 or higher.
- Record confidence: below 0.50.
- Simulated block expiration: 300 seconds.
- Uncertain detection patterns remain alerts.
- Existing ZTNA rules and original fixtures are preserved.

### Limitations

- Responses operate in simulation mode.
- Actual enforcement is disabled.
- Live ZTNA deny-rule integration is not implemented.
- Results are based on synthetic fixture testing.
- Official bonus evaluation has not been verified.

### Verification Commands

    npm run xdr:run -- web-injection
    npm run decider:test

## SUPERNOVA XDR Bonus - Integration Results

| Module | Total | Block | Alert | Record |
|---|---:|---:|---:|---:|
| brute-force | 28 | 10 | 9 | 9 |
| web-injection | 26 | 7 | 10 | 9 |
| known-cve | 24 | 4 | 6 | 14 |
| persistence | 24 | 5 | 6 | 13 |
| privilege | 26 | 4 | 6 | 16 |
| exfiltration | 30 | 10 | 10 | 10 |
| Total | 158 | 40 | 47 | 71 |

- All six modules executed successfully.
- Existing ZTNA regression tests: 4/4 passed.
- Results are based on synthetic fixtures.
- Block decisions are simulated, not live enforcement.
- Official XDR judge scores are not fully verified.
- Production deployment status: Ready.
- Validation commit: f06f4b0cafc91b1f65d911d09a76e0c5abe2bf28

### XDR-03 Known CVE Validation

- Total alerts: 24
- Block candidates: 3
- Alert: 7
- Record: 14
- Normal events: 8
- False blocks: 0
- Simulated response logs: 24
- Actual enforcement: 0
- ZTNA regression tests: 4/4 passed
- Independent decision module without imports
- Detection coverage remains incomplete.
- Official judge result is not verified.

### XDR-04 Persistence Validation

- Total alerts: 24
- Block candidates: 8
- Alert: 8
- Record: 8
- Normal events: 8
- False blocks: 0
- Detection patterns: 4
- Extracted alerts: 24
- Simulated response logs: 24
- Block expiration records: 8
- Actual enforcement: 0
- ZTNA regression tests: 4/4 passed
- Independent decision module without imports
- Original fixtures and existing ZTNA rules preserved
- Live device isolation is not implemented.
- Detection relies partly on synthetic alert descriptions.
- Official judge result is not verified.

Verification:

    npm run xdr:run -- persistence
    npm run decider:test

### XDR-05 Privilege Escalation Validation

- Total alerts: 26
- Block candidates: 9
- Alert: 8
- Record: 9
- Normal events: 9
- False blocks: 0
- Detection patterns: 4
- Extracted alerts: 26
- Simulated response logs: 26
- Block expiration records: 9
- Actual enforcement: 0
- ZTNA regression tests: 4/4 passed
- Independent decision module without imports
- No mutable source history
- Original fixtures and existing ZTNA rules preserved
- Live session revocation is not implemented.
- Detection relies partly on synthetic alert descriptions.
- Official judge result is not verified.

Verification:

    npm run xdr:run -- privilege
    npm run decider:test

### XDR-06 Data Exfiltration Validation

- Total alerts: 30
- Block candidates: 10
- Alert: 10
- Record: 10
- Normal events: 10
- False blocks: 0
- Detection patterns: 4
- MITRE ATT&CK: T1041, T1048
- Extracted alerts: 30
- Simulated response logs: 30
- Block expiration records: 10
- Actual enforcement: 0
- ZTNA regression tests: 4/4 passed
- Independent decision module without imports
- Original fixtures and existing ZTNA rules preserved
- Live destination blocking is not implemented.
- Detection relies partly on synthetic alert descriptions.
- Historical transfer baselines are not implemented.
- Official judge result is not verified.

Verification:

    npm run xdr:run -- exfiltration
    npm run decider:test
