# doongzi-frontend

둥지 프론트엔드 저장소입니다. 현재 기준으로는 레거시 MVP 코드를 정리하면서, 새 백엔드 계약에 맞춰 점진적으로 재구성한 상태입니다.

## 현재 상태

- `auth`는 새 백엔드 `/api/v1/auth` 기준으로 연결되어 있습니다.
- `profile`은 `users`, `nests` API 인터페이스를 통해 실제 호출을 시도합니다.
- `scan`, `checklist`는 아직 레거시 webhook 경로를 사용합니다.
- `registry`, `ledger` 발급은 dev용 `nestId`가 있을 때만 새 백엔드 발급 API를 테스트할 수 있습니다.
- 체크리스트 완료 상태 저장은 아직 서버 저장이 아니라 브라우저 로컬 fallback입니다.

## 주요 라우트

- `/`
- `/login`
- `/signup`
- `/scan`
- `/checklist`
- `/profile`
- `/profile/nests/new`
- `/mypage`
  - 기존 경로 호환용 alias이며 `/profile`로 연결됩니다.

## 환경 변수

현재 코드가 읽는 환경 변수는 아래와 같습니다.

```env
VITE_API_BASE_URL=/api/v1
VITE_API_TIMEOUT=10000
VITE_DEBUG=false
VITE_LEGACY_SCAN_WEBHOOK_URL=
VITE_LEGACY_CHECKLIST_WEBHOOK_URL=
VITE_DEV_NEST_ID=
```

설명:

- `VITE_API_BASE_URL`
  - 새 백엔드 API 기본 경로입니다.
- `VITE_API_TIMEOUT`
  - 공용 API 클라이언트 timeout입니다.
- `VITE_DEBUG`
  - 디버그 로그 출력 여부입니다.
- `VITE_LEGACY_SCAN_WEBHOOK_URL`
  - 레거시 scan 연동용 webhook URL입니다.
- `VITE_LEGACY_CHECKLIST_WEBHOOK_URL`
  - 레거시 checklist 연동용 webhook URL입니다.
- `VITE_DEV_NEST_ID`
  - `registry`, `ledger` 발급 API를 로컬에서 테스트할 때 사용하는 dev용 둥지 ID입니다.

## 실행

```powershell
npm install
npm run dev
```

빌드:

```powershell
npm run build
```

타입체크:

```powershell
npm exec -- tsc --noEmit
```

## 디렉터리 개요

```text
src/
  api/
    auth.ts
    users.ts
    nests.ts
    analysis.ts
    scan.ts
    checklist.ts
    legacy.ts
  components/
    checklist/
    common/
    profile/
  config/
    env.ts
  context/
    AuthContext.tsx
  pages/
    HomePage.tsx
    LoginPage.tsx
    SignupPage.tsx
    ScanPage.tsx
    ChecklistPage.tsx
    ProfilePage.tsx
    ProfileNestCreatePage.tsx
  routes/
    paths.ts
    ProtectedRoute.tsx
  styles/
    theme.ts
  utils/
    tokenStorage.ts
```

## 연동 상태 요약

| 영역 | 상태 | 비고 |
| --- | --- | --- |
| Auth | 연결 완료 | `/api/v1/auth` 기준 |
| Users | 인터페이스 준비 | 백엔드 구현 상태에 따라 일부 실패 가능 |
| Nests | 인터페이스 준비 | 백엔드 구현 상태에 따라 일부 실패 가능 |
| Scan | 레거시 유지 | webhook 기반 |
| Checklist | 레거시 유지 | webhook 기반, 상태 저장은 local fallback |
| Registry/Ledger 발급 | dev 테스트 가능 | `VITE_DEV_NEST_ID` 필요 |
| Report/Export | 레거시 유지 | checklist webhook 경유 |

## 현재 작업 방향

- 레거시 webhook 의존을 한 곳으로 모아 교체 지점을 줄인 상태입니다.
- 이후 우선순위는 `실제 백엔드 구현분으로 교체 가능한 화면부터 전환`입니다.
- 백엔드가 아직 비어 있는 도메인은 화면에서 명시적으로 `미연결/준비중` 상태를 보여주도록 유지합니다.
