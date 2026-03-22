export const routes = {
  home: '/',
  login: '/login',
  signup: '/signup',
  checklist: '/checklist',
  scan: '/scan',
  profile: '/profile',
  profileNestNew: '/profile/nests/new',
  profileNestDetail: '/profile/nests/:nestId',
  legacyMyPage: '/mypage',
} as const;

export const nestDetailPath = (nestId: string) => `/profile/nests/${nestId}`;

export const isProfileRoute = (pathname: string) =>
  pathname === routes.profile ||
  pathname === routes.legacyMyPage ||
  pathname.startsWith(`${routes.profile}/`);
