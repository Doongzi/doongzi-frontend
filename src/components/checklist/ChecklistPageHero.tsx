import { COLORS } from './checklistContent';

const HERO_STYLE = {
  textAlign: 'center',
  padding: '20px 20px 60px',
  backgroundColor: COLORS.bgMain,
} as const;

const HERO_ROW_STYLE = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  marginBottom: '12px',
} as const;

const HERO_IMAGE_STYLE = {
  width: '80px',
  height: '80px',
  objectFit: 'contain',
} as const;

const HERO_TITLE_STYLE = {
  fontSize: '32px',
  fontWeight: '700',
  color: COLORS.textMain,
  marginBottom: '12px',
} as const;

const HERO_DESCRIPTION_STYLE = {
  fontSize: '16px',
  color: COLORS.textSub,
} as const;

const HERO_IMAGE_ALT = '둥지스캔';
const HERO_TITLE = '둥지 계약 체크리스트';
const HERO_DESCRIPTION = '전세사기 없는 집 구하기, 함께 해요!';

export default function ChecklistPageHero() {
  return (
    <div style={HERO_STYLE}>
      <div style={HERO_ROW_STYLE}>
        <img
          src="/scan.png"
          alt={HERO_IMAGE_ALT}
          style={HERO_IMAGE_STYLE}
        />
        <h1 style={HERO_TITLE_STYLE}>{HERO_TITLE}</h1>
      </div>
      <p style={HERO_DESCRIPTION_STYLE}>{HERO_DESCRIPTION}</p>
    </div>
  );
}
