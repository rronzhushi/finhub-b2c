import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/auth';
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminLogin } from './pages/AdminLogin';
import { CustomerDashboard } from './pages/CustomerDashboard';
import { CustomerLogin } from './pages/CustomerLogin';
import { CustomerRegister } from './pages/CustomerRegister';
import { ProtectedRoute } from './router/ProtectedRoute';

function RootRedirect() {
  const { user } = useAuth();
  if (user?.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
  if (user?.role === 'CUSTOMER') return <Navigate to="/dashboard" replace />;
  return <Navigate to="/login" replace />;
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<CustomerLogin />} />
      <Route path="/register" element={<CustomerRegister />} />
      <Route path="/admin/login" element={<AdminLogin />} />

      <Route element={<ProtectedRoute requiredRole="CUSTOMER" />}>
        <Route path="/dashboard" element={<CustomerDashboard />} />
      </Route>

      <Route element={<ProtectedRoute requiredRole="ADMIN" />}>
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
      </Route>

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}
