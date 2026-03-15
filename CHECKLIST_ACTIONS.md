# Checklist Actions

현재 체크리스트 화면은 예전 `actionType` 중심 문서와 다르게 동작합니다. 지금 기준의 핵심은 아래 두 가지입니다.

- 화면 버튼은 `label`이 아니라 `actionId` 중심으로 해석합니다.
- 실제 처리 경로는 `legacy checklist webhook`과 `backend analysis issuance`가 혼재합니다.

## 현재 action 해석 구조

관련 파일:

- `src/components/checklist/types.ts`
- `src/components/checklist/checklistContent.tsx`
- `src/components/checklist/checklistActions.ts`
- `src/components/checklist/useChecklistActionFlow.ts`

주요 `actionId`:

- `risk`
- `insurance`
- `registry`
- `contract`
- `building`

## 버튼별 현재 동작

### risk

- `RiskAnalysisModal`을 엽니다.
- 실제 분석 요청은 레거시 checklist webhook 경계를 사용합니다.

### insurance

- `InsuranceCheckModal`을 엽니다.
- 실제 보증보험 점검은 레거시 checklist webhook 경계를 사용합니다.
- `VITE_DEV_NEST_ID`가 있으면 dev용 문서 발급을 보조적으로 사용할 수 있습니다.

### registry

- `DocumentAnalysisModal`을 열고 등기부등본 관련 흐름을 시작합니다.
- 기본 분석 흐름은 기존 레거시 경계를 유지합니다.
- `VITE_DEV_NEST_ID`가 있으면 새 백엔드 발급 API를 통해 발급 요청 및 상태 조회를 테스트할 수 있습니다.

### building

- `DocumentAnalysisModal`을 열고 건축물대장 관련 흐름을 시작합니다.
- dev 환경에서는 새 백엔드 발급 API 테스트가 가능합니다.

### contract

- `DocumentAnalysisModal`을 열고 계약서 관련 분석 흐름을 시작합니다.
- 현재는 레거시 checklist webhook 경계가 기본입니다.

## 상단 액션

체크리스트 화면 상단에는 별도 페이지 액션이 있습니다.

### PDF 내보내기

- 현재는 레거시 checklist 연동 경계를 사용합니다.
- 서버 저장 기반 리포트 API로 아직 바뀌지 않았습니다.

### 메일 보내기

- 현재는 레거시 checklist 연동 경계를 사용합니다.

## 저장 상태

체크리스트 체크 상태는 아직 서버 저장이 아닙니다.

- `src/components/checklist/checklistAdapter.ts`
- 현재 동작: 브라우저 localStorage fallback

즉:

- 새로고침 후 상태는 브라우저 기준으로 복원될 수 있음
- 다른 기기나 다른 브라우저와는 동기화되지 않음
- 화면에는 서버 저장 미연결 안내를 노출함

## 현재 문서 타입 연결

`DocumentAnalysisModal`에서 다루는 문서 타입은 현재 아래 기준입니다.

- 등기부등본
- 임대차계약서
- 건축물대장

이 중 `등기부등본`, `건축물대장`은 dev 환경에서 새 백엔드 발급 API 테스트 경로가 있습니다.

## 정리

현재 체크리스트 액션 구조는 `완전한 백엔드 전환` 상태가 아닙니다.

- 화면 액션 해석은 feature 내부 helper와 hook으로 정리됨
- 실제 호출은 legacy와 backend가 병행됨
- 저장은 local fallback

이 문서는 이후 checklist 서버 API가 열리면 다시 갱신해야 합니다.
