import { ExternalLink, FileText, MapPinned } from 'lucide-react';
import type { ProfileActionCard } from './types';
import { PROFILE_COLORS, profileCardStyle } from './profileTheme';

type ProfileActionCardsSectionProps = {
  cards: ProfileActionCard[];
  onActionClick: (route: string) => void;
};

const ACTION_ICONS = {
  checklist: FileText,
  scan: ExternalLink,
  nest: MapPinned,
} as const;

export default function ProfileActionCardsSection({
  cards,
  onActionClick,
}: ProfileActionCardsSectionProps) {
  return (
    <section
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: '16px',
        marginBottom: '24px',
      }}
    >
      {cards.map(({ title, description, buttonLabel, route, icon }) => {
        const Icon = ACTION_ICONS[icon];

        return (
          <article key={title} style={{ ...profileCardStyle, padding: '24px' }}>
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '16px',
                backgroundColor: PROFILE_COLORS.mutedBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: PROFILE_COLORS.primary,
                marginBottom: '16px',
              }}
            >
              <Icon size={24} />
            </div>
            <h2
              style={{
                fontSize: '20px',
                fontWeight: '700',
                color: PROFILE_COLORS.textMain,
                margin: '0 0 10px',
              }}
            >
              {title}
            </h2>
            <p
              style={{
                fontSize: '14px',
                lineHeight: '1.6',
                color: PROFILE_COLORS.textSub,
                margin: '0 0 20px',
              }}
            >
              {description}
            </p>
            <button
              onClick={() => onActionClick(route)}
              style={{
                width: '100%',
                padding: '14px 16px',
                borderRadius: '12px',
                border: 'none',
                backgroundColor: PROFILE_COLORS.primary,
                color: PROFILE_COLORS.white,
                fontSize: '14px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
              onMouseEnter={(event) => {
                event.currentTarget.style.backgroundColor = PROFILE_COLORS.primaryDark;
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.backgroundColor = PROFILE_COLORS.primary;
              }}
            >
              {buttonLabel}
            </button>
          </article>
        );
      })}
    </section>
  );
}
