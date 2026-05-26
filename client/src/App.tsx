import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { RequireRole } from '@/routes/RequireRole';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import ChangePassword from '@/pages/ChangePassword';
import CreateUser from '@/pages/CreateUser';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/change-password" element={<ChangePassword />} />

        <Route element={<RequireRole role="admin" />}>
          <Route path="/admin/create-user" element={<CreateUser />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
