import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { routes } from './paths';

export default function ProtectedRoute() {
  const location = useLocation();
  const { isBootstrapped, isLoggedIn } = useAuth();

  if (!isBootstrapped) {
    return null;
  }

  if (!isLoggedIn) {
    return <Navigate to={routes.login} replace state={{ from: location }} />;
  }

  return <Outlet />;
}
