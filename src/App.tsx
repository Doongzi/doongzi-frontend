import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import ChecklistPage from './pages/ChecklistPage';
import LedgerReportPage from './pages/LedgerReportPage';
import RegistryLlmReportPage from './pages/RegistryLlmReportPage';
import LoginPage from './pages/LoginPage';
import PasswordResetPage from './pages/PasswordResetPage';
import SignupPage from './pages/SignupPage';
import TermsPage from './pages/TermsPage';
import KakaoCallbackPage from './pages/KakaoCallbackPage';
import GoogleCallbackPage from './pages/GoogleCallbackPage';
import NaverCallbackPage from './pages/NaverCallbackPage';
import NestSelectPage from './pages/NestSelectPage';
import NestDetailRedirect from './routes/NestDetailRedirect';
import { AuthProvider } from './context/AuthContext';
import { NestProvider } from './context/NestContext';
import { NotificationProvider } from './context/NotificationContext';
import ProtectedRoute from './routes/ProtectedRoute';
import { routes } from './routes/paths';

function AppContent() {
  return (
    <Routes>
      <Route path={routes.home} element={<LandingPage />} />
      <Route path={routes.login} element={<LoginPage />} />
      <Route path={routes.passwordReset} element={<PasswordResetPage />} />
      <Route path={routes.signupTerms} element={<TermsPage />} />
      <Route path={routes.signup} element={<SignupPage />} />
      <Route path={routes.kakaoCallback} element={<KakaoCallbackPage />} />
      <Route path={routes.googleCallback} element={<GoogleCallbackPage />} />
      <Route path={routes.naverCallback} element={<NaverCallbackPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path={routes.nests} element={<NestSelectPage />} />
        <Route path={routes.nestDetail} element={<NestDetailRedirect />} />
        <Route path={routes.nestChecklist} element={<ChecklistPage />} />
        <Route path={routes.nestRegistryLlmReport} element={<RegistryLlmReportPage />} />
        <Route path={routes.nestLedgerReport} element={<LedgerReportPage />} />
      </Route>

      {/* 레거시 리다이렉트 */}
      <Route path={routes.profile} element={<Navigate to={routes.nests} replace />} />
      <Route path={routes.profileNestNew} element={<Navigate to={routes.nests} replace />} />
      <Route path="/profile/nests/:nestId" element={<Navigate to={routes.nests} replace />} />
      <Route path={routes.legacyMyPage} element={<Navigate to={routes.nests} replace />} />
      <Route path={routes.checklist} element={<Navigate to={routes.nests} replace />} />
      <Route path="*" element={<Navigate to={routes.home} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <NotificationProvider>
          <NestProvider>
            <AppContent />
          </NestProvider>
        </NotificationProvider>
      </AuthProvider>
    </Router>
  );
}
