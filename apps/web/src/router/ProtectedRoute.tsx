import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/auth';

interface Props {
  requiredRole?: 'ADMIN' | 'CUSTOMER';
}

export function ProtectedRoute({ requiredRole }: Props) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to={requiredRole === 'ADMIN' ? '/admin/login' : '/login'} replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to={user.role === 'ADMIN' ? '/admin/dashboard' : '/dashboard'} replace />;
  }

  return <Outlet />;
}
