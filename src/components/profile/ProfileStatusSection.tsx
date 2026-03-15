import { PROFILE_COLORS, profileCardStyle } from './profileTheme';

type ProfileStatusSectionProps = {
  readyItems: string[];
  liveApiItems: string[];
  blockedItems: string[];
};

export default function ProfileStatusSection({
  readyItems,
  liveApiItems,
  blockedItems,
}: ProfileStatusSectionProps) {
  return (
    <section
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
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
          현재 가능한 작업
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
            backgroundColor: PROFILE_COLORS.mutedBg,
            color: PROFILE_COLORS.primary,
            fontSize: '13px',
            fontWeight: '700',
          }}
        >
          이번 빌드에서 확인한 연동 상태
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
          {liveApiItems.map((item) => (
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
          아직 백엔드 구현 대기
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
