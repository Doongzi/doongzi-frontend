import { routes } from '../routes/paths';
import type { ProfileActionCard } from '../components/profile/types';

export const profileActionCards: ProfileActionCard[] = [
  {
    title: '체크리스트 이어가기',
    description: '현재 프론트와 백엔드에서 가장 먼저 맞춰야 하는 핵심 사용자 흐름입니다.',
    buttonLabel: '체크리스트로 이동',
    route: routes.checklist,
    icon: 'checklist',
  },
  {
    title: '문서 발급/스캔 확인',
    description: '문서 업로드와 발급 흐름은 scan 영역에서 먼저 이어갈 수 있습니다.',
    buttonLabel: 'scan 화면으로 이동',
    route: routes.scan,
    icon: 'scan',
  },
  {
    title: '둥지 등록 진입',
    description: '실제 nests API는 아직 비어 있어도, 현재 허용된 진입 동선은 여기서 이어집니다.',
    buttonLabel: '둥지 진입 페이지 보기',
    route: routes.profileNestNew,
    icon: 'nest',
  },
];

export const readyProfileItems = [
  '로그인 세션 유지와 보호 라우트 동작',
  '회원가입 후 profile/nests/new 진입 흐름',
  '체크리스트와 scan 화면으로의 공용 진입',
];

export const blockedProfileItems = [
  '사용자 상세 프로필 조회/수정 API',
  '둥지 생성/조회/선택 API',
  '관심목록, 저장 링크, 대화 기록 같은 구 레거시 mock 섹션',
];
