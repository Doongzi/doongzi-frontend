export const PROFILE_COLORS = {
  bg: '#F2E5D5',
  card: '#FFFFFF',
  textMain: '#402211',
  textSub: '#857162',
  primary: '#A68263',
  primaryDark: '#8C6F5D',
  border: '#E6D8CC',
  white: '#FFFFFF',
  mutedBg: 'rgba(166, 130, 99, 0.12)',
  successBg: 'rgba(59, 122, 87, 0.08)',
  successText: '#3B7A57',
  warningBg: 'rgba(140, 7, 7, 0.08)',
  warningText: '#8C0707',
} as const;

export const profileCardStyle = {
  backgroundColor: PROFILE_COLORS.card,
  borderRadius: '20px',
  border: `1px solid ${PROFILE_COLORS.border}`,
  boxShadow: '0 10px 30px rgba(64, 34, 17, 0.08)',
} as const;

export const formatProfileDateTime = (value: number) =>
  new Date(value).toLocaleString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
