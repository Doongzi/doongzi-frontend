# API Usage

현재 프론트엔드는 두 종류의 API 경계를 함께 사용합니다.

- 새 백엔드 `/api/v1` 기반 API
- 레거시 webhook 기반 API

핵심 원칙은 `새 백엔드가 구현된 기능은 backend-first`, 아직 없는 기능은 `legacy 유지`입니다.

## API 클라이언트 구조

### 1. backend API

- 파일: `src/api/index.ts`
- 기본 base URL: `VITE_API_BASE_URL`
- 인증 헤더: `AuthContext`와 `tokenStorage`를 통해 access token 주입
- 응답 형식: `ApiEnvelope<T>` 또는 백엔드 `BaseResponse` 계열

사용 모듈:

- `src/api/auth.ts`
- `src/api/users.ts`
- `src/api/nests.ts`
- `src/api/analysis.ts`

### 2. legacy API

- 파일: `src/api/legacy.ts`
- 대상:
  - `VITE_LEGACY_SCAN_WEBHOOK_URL`
  - `VITE_LEGACY_CHECKLIST_WEBHOOK_URL`
- 목적:
  - scan/checklist 레거시 연동 중복 제거
  - fallback 응답 형식 통일
  - 이후 백엔드 교체 시 수정 지점 축소

사용 모듈:

- `src/api/scan.ts`
- `src/api/checklist.ts`

## 모듈별 상태

### auth.ts

새 백엔드에 연결된 인증 모듈입니다.

- 이메일 인증코드 발송
- 이메일 인증코드 검증
- 랜덤 닉네임 조회
- 회원가입
- 로그인
- 소셜 로그인
- 토큰 재발급
- 로그아웃
- 비밀번호 재설정

### users.ts

사용자 정보 API 인터페이스입니다.

- `getMe`
- `updateMe`

프론트에서는 실제 호출을 시도하지만, 백엔드 구현 상태에 따라 일부 엔드포인트는 비어 있을 수 있습니다.

### nests.ts

둥지 API 인터페이스입니다.

- `list`
- `get`
- `create`
- `update`
- `remove`

프론트에서는 구조를 먼저 맞춰둔 상태이며, 실제 사용 가능 여부는 백엔드 구현 상태를 따릅니다.

### analysis.ts

새 백엔드의 문서 발급 API입니다.

- `registry` 발급 요청
- `ledger` 발급 요청
- 발급 상태 조회
- 발급 완료까지 polling

현재는 dev 테스트용 연결만 일부 화면에 붙어 있습니다.

### scan.ts

레거시 문서 스캔 webhook 래퍼입니다.

- multipart 업로드
- 레거시 응답 normalize
- 실패 fallback 응답 생성

### checklist.ts

레거시 체크리스트/분석 webhook 래퍼입니다.

- 문서 분석
- 이메일 발송
- PDF 내보내기
- 위험도 분석
- 보증보험 점검

## 환경 변수

```env
VITE_API_BASE_URL=/api/v1
VITE_API_TIMEOUT=10000
VITE_DEBUG=false
VITE_LEGACY_SCAN_WEBHOOK_URL=
VITE_LEGACY_CHECKLIST_WEBHOOK_URL=
VITE_DEV_NEST_ID=
```

### 개발 프록시

`vite.config.ts` 기준:

- `/api/v1`는 기본적으로 새 백엔드로 프록시됩니다.
- `/api/scan`, `/api/checklist`는 `VITE_DEV_LEGACY_PROXY_TARGET`이 있을 때만 프록시됩니다.

## 체크리스트 저장 전략

체크리스트 완료 상태는 아직 서버와 연결되어 있지 않습니다.

- 파일: `src/components/checklist/checklistAdapter.ts`
- 현재 동작: 브라우저 localStorage fallback
- 화면에는 `서버 저장 미연결` 상태를 명시합니다.

즉, 현재 체크리스트는 `저장되는 것처럼 보이는 fake state`가 아니라, `브라우저 임시 저장`으로 동작합니다.

## 구현 우선순위 원칙

- 새 백엔드 구현분이 있으면 해당 API로 연결
- 아직 없는 영역은 legacy 경계 유지
- 실제 구현이 없는 API는 화면에서 `blocked` 또는 `미연결` 상태를 보여주고, 성공한 것처럼 꾸미지 않음
