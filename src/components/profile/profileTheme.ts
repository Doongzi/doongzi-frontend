import { WARM_THEME_COLORS, WARM_THEME_SHADOWS } from '../../styles/theme';

export const PROFILE_COLORS = {
  bg: WARM_THEME_COLORS.bg,
  card: WARM_THEME_COLORS.card,
  textMain: WARM_THEME_COLORS.textMain,
  textSub: WARM_THEME_COLORS.textSub,
  primary: WARM_THEME_COLORS.primary,
  primaryDark: WARM_THEME_COLORS.primaryDark,
  border: WARM_THEME_COLORS.border,
  white: WARM_THEME_COLORS.white,
  mutedBg: WARM_THEME_COLORS.mutedBg,
  successBg: WARM_THEME_COLORS.successBg,
  successText: WARM_THEME_COLORS.successText,
  warningBg: WARM_THEME_COLORS.errorBg,
  warningText: WARM_THEME_COLORS.errorText,
} as const;

export const profileCardStyle = {
  backgroundColor: PROFILE_COLORS.card,
  borderRadius: '20px',
  border: `1px solid ${PROFILE_COLORS.border}`,
  boxShadow: WARM_THEME_SHADOWS.floating,
} as const;

export const formatProfileDateTime = (value: number) =>
  new Date(value).toLocaleString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
