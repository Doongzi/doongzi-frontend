export const routes = {
  home: '/',
  login: '/login',
  passwordReset: '/password-reset',
  signupTerms: '/signup/terms',
  signup: '/signup',
  kakaoCallback: '/oauth/kakao/callback',
  googleCallback: '/oauth/google/callback',
  naverCallback: '/oauth/naver/callback',
  nests: '/nests',
  nestDetail: '/nests/:nestId',
  nestChecklist: '/nests/:nestId/checklist',
  nestRegistryLlmReport: '/nests/:nestId/reports/registry-llm',
  nestLedgerReport: '/nests/:nestId/reports/ledger',

  // legacy (리다이렉트 전용)
  checklist: '/checklist',
  profile: '/profile',
  profileNestNew: '/profile/nests/new',
  profileNestDetail: '/profile/nests/:nestId',
  legacyMyPage: '/mypage',
} as const;

export const nestDetailPath = (nestId: string) => `/nests/${nestId}`;
export const nestChecklistPath = (nestId: string) => `/nests/${nestId}/checklist`;
export const nestRegistryLlmReportPath = (nestId: string) =>
  `/nests/${nestId}/reports/registry-llm`;
export const nestLedgerReportPath = (nestId: string) =>
  `/nests/${nestId}/reports/ledger`;

export const isProfileRoute = (pathname: string) =>
  pathname === routes.profile ||
  pathname === routes.legacyMyPage ||
  pathname.startsWith(`${routes.profile}/`);
