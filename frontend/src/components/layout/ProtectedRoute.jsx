import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { homeFor, useAuth } from '../../context/AuthContext';
import { Loading } from '../ui/Feedback';

/** Exige sesión iniciada y, opcionalmente, uno de los roles indicados. */
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Loading label="Verificando tu sesión…" />;
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search + location.hash }} />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={homeFor(user.role)} replace />;
  }
  return <Outlet />;
}
