import { routes } from '../routes/paths';
import type { ProfileActionCard } from '../components/profile/types';

export const profileActionCards: ProfileActionCard[] = [
  {
    title: '체크리스트 점검',
    description: '임대차 준비 단계에서 필요한 체크리스트를 확인하고 현재 진행 상태를 점검합니다.',
    buttonLabel: '체크리스트로 이동',
    route: routes.checklist,
    icon: 'checklist',
  },
  {
    title: '문서 스캔과 발급',
    description: '보유 문서를 업로드하거나 발급 API를 테스트해서 분석 준비 흐름을 확인합니다.',
    buttonLabel: '스캔 화면으로 이동',
    route: routes.scan,
    icon: 'scan',
  },
  {
    title: '둥지 등록 준비',
    description: 'nests API가 열리기 전까지는 생성 안내 페이지로 들어가서 필요한 흐름과 상태를 확인합니다.',
    buttonLabel: '둥지 등록 안내 보기',
    route: routes.profileNestNew,
    icon: 'nest',
  },
];
