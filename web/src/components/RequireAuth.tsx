import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

type RequireAuthProps = {
  children: ReactNode;
  role?: 'admin' | 'pos_user' | 'user';
};

function RequireAuth({ children, role }: RequireAuthProps) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (role && user.role !== role) {
    return <Navigate to={user.role === 'pos_user' ? '/pos' : '/admin'} replace />;
  }

  return <>{children}</>;
}

export default RequireAuth;
