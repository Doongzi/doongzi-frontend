import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './pages/HomePage';
import ChecklistPage from './pages/ChecklistPage';
import ScanPage from './pages/ScanPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import ProfilePage from './pages/ProfilePage';
import ProfileNestCreatePage from './pages/ProfileNestCreatePage';
import ProfileNestDetailPage from './pages/ProfileNestDetailPage';
import { AuthProvider } from './context/AuthContext';
import { NestProvider } from './context/NestContext';
import { NotificationProvider } from './context/NotificationContext';
import ProtectedRoute from './routes/ProtectedRoute';
import { routes } from './routes/paths';

function AppContent() {
  return (
    <Routes>
      <Route path={routes.home} element={<HomePage />} />
      <Route path={routes.login} element={<LoginPage />} />
      <Route path={routes.signup} element={<SignupPage />} />
      <Route path={routes.profileNestNew} element={<ProfileNestCreatePage />} />
      <Route element={<ProtectedRoute />}>
        <Route path={routes.checklist} element={<ChecklistPage />} />
        <Route path={routes.scan} element={<ScanPage />} />
        <Route path={routes.profile} element={<ProfilePage />} />
        <Route path={routes.profileNestDetail} element={<ProfileNestDetailPage />} />
      </Route>
      <Route path={routes.legacyMyPage} element={<Navigate to={routes.profile} replace />} />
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
