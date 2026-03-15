export const routes = {
  home: '/',
  login: '/login',
  signup: '/signup',
  checklist: '/checklist',
  scan: '/scan',
  profile: '/profile',
  profileNestNew: '/profile/nests/new',
  legacyMyPage: '/mypage',
} as const;

export const isProfileRoute = (pathname: string) =>
  pathname === routes.profile ||
  pathname === routes.legacyMyPage ||
  pathname.startsWith(`${routes.profile}/`);
