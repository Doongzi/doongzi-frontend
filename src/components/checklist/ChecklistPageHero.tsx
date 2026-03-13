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

const HERO_IMAGE_ALT = '\uB465\uC9C0\uC2A4\uCE94';
const HERO_TITLE = '\uB465\uC9C0 \uACC4\uC57D \uCCB4\uD06C\uB9AC\uC2A4\uD2B8';
const HERO_DESCRIPTION = '\uC804\uC138\uC0AC\uAE30 \uC5C6\uB294 \uC9D1 \uAD6C\uD558\uAE30, \uD568\uAED8 \uD574\uC694!';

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
