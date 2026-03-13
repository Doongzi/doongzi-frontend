import { PROFILE_COLORS, profileCardStyle } from './profileTheme';

type ProfileStatusSectionProps = {
  readyItems: string[];
  blockedItems: string[];
};

export default function ProfileStatusSection({
  readyItems,
  blockedItems,
}: ProfileStatusSectionProps) {
  return (
    <section
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '16px',
      }}
    >
      <article style={{ ...profileCardStyle, padding: '24px' }}>
        <h2
          style={{
            fontSize: '18px',
            fontWeight: '700',
            color: PROFILE_COLORS.textMain,
            margin: '0 0 14px',
          }}
        >
          지금 가능한 것
        </h2>
        <ul
          style={{
            margin: 0,
            paddingLeft: '18px',
            color: PROFILE_COLORS.textSub,
            fontSize: '14px',
            lineHeight: '1.8',
          }}
        >
          {readyItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </article>

      <article style={{ ...profileCardStyle, padding: '24px' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '14px',
            padding: '8px 12px',
            borderRadius: '999px',
            backgroundColor: PROFILE_COLORS.warningBg,
            color: PROFILE_COLORS.warningText,
            fontSize: '13px',
            fontWeight: '700',
          }}
        >
          백엔드 대기 상태
        </div>
        <ul
          style={{
            margin: 0,
            paddingLeft: '18px',
            color: PROFILE_COLORS.textSub,
            fontSize: '14px',
            lineHeight: '1.8',
          }}
        >
          {blockedItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </article>
    </section>
  );
}
