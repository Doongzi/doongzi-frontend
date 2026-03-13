import { useNavigate } from 'react-router-dom';
import ProfileActionCardsSection from '../components/profile/ProfileActionCardsSection';
import ProfileStatusSection from '../components/profile/ProfileStatusSection';
import UserInfoSection from '../components/profile/UserInfoSection';
import { PROFILE_COLORS, formatProfileDateTime } from '../components/profile/profileTheme';
import Navigation from '../components/common/Navigation';
import { useAuth } from '../context/AuthContext';
import { blockedProfileItems, profileActionCards, readyProfileItems } from '../data/mockProfile';

export default function ProfilePage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const accessTokenExpiresAt = session ? session.issuedAt + session.expiresIn * 1000 : null;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: PROFILE_COLORS.bg }}>
      <Navigation />

      <main
        style={{
          maxWidth: '1080px',
          margin: '0 auto',
          padding: '48px 24px 72px',
        }}
      >
        <UserInfoSection
          tokenType={session?.tokenType ?? null}
          issuedAtLabel={session ? formatProfileDateTime(session.issuedAt) : '확인 불가'}
          expiresAtLabel={accessTokenExpiresAt ? formatProfileDateTime(accessTokenExpiresAt) : '확인 불가'}
        />

        <ProfileActionCardsSection
          cards={profileActionCards}
          onActionClick={(route) => navigate(route)}
        />

        <ProfileStatusSection
          readyItems={readyProfileItems}
          blockedItems={blockedProfileItems}
        />
      </main>
    </div>
  );
}
