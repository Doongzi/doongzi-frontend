import { routes } from '../../routes/paths';
import type { PropertyType, UserProvider } from '../../types/profile';
import type { ProfileActionCard } from './types';

export const PROFILE_PROVIDER_LABELS: Record<UserProvider, string> = {
  LOCAL: '이메일',
  GOOGLE: 'Google',
  KAKAO: 'Kakao',
  NAVER: 'Naver',
};

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  APARTMENT: '아파트',
  OFFICETEL: '오피스텔',
  VILLA: '연립·다세대',
  DETACHED: '단독주택',
  MULTI_FAMILY: '다가구주택',
};

export const PROFILE_READY_ITEMS = [
  '인증 세션 복원과 보호 라우트가 실제로 동작합니다.',
  '체크리스트, 스캔, 둥지 생성 안내 페이지로 바로 이동할 수 있습니다.',
  '체크리스트 상태는 브라우저 저장소에 임시 저장됩니다.',
];

export const PROFILE_BLOCKED_ITEMS = [
  'users 수정 API와 nests CRUD API는 아직 백엔드 구현 상태에 따라 제한될 수 있습니다.',
  '둥지 상세, 체크리스트 서버 저장, 리포트 조회는 아직 정식 연동 범위가 아닙니다.',
  '미구현 영역은 성공처럼 보이지 않도록 blocked 상태로 그대로 노출합니다.',
];

export const PROFILE_ACTION_CARDS: ProfileActionCard[] = [
  {
    title: '체크리스트 확인',
    description:
      '계약 전 준비 단계에서 필요한 체크리스트를 보고, 현재 진행 상태를 바로 점검합니다.',
    buttonLabel: '체크리스트로 이동',
    route: routes.checklist,
    icon: 'checklist',
  },
  {
    title: '문서 스캔과 발급',
    description:
      '보유 문서를 업로드하거나 dev 환경에서 발급 API를 테스트하며 분석 준비 상태를 확인합니다.',
    buttonLabel: '스캔 화면으로 이동',
    route: routes.scan,
    icon: 'scan',
  },
  {
    title: '둥지 등록 준비',
    description:
      'nests API가 완전히 열리기 전까지는 생성 안내 페이지에서 현재 진입 흐름과 상태를 확인합니다.',
    buttonLabel: '둥지 등록 안내 보기',
    route: routes.profileNestNew,
    icon: 'nest',
  },
];
