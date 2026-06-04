import { Routes, Route, Navigate } from 'react-router-dom';
import { Role } from '@/types';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { RequireRole } from '@/routes/RequireRole';
import { AppLayout } from '@/routes/AppLayout';
import Login from '@/pages/Login';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import Dashboard from '@/pages/Dashboard';
import ChangePassword from '@/pages/ChangePassword';
import CreateUser from '@/pages/CreateUser';
import Directory from '@/pages/Directory';
import EmployeeProfile from '@/pages/EmployeeProfile';
import EditEmployee from '@/pages/EditEmployee';
import LeaveTypesConfig from '@/pages/LeaveTypesConfig';
import PolicyDocs from '@/pages/PolicyDocs';
import Chat from '@/pages/Chat';
import SubmitLeave from '@/pages/SubmitLeave';
import MyLeave from '@/pages/MyLeave';
import ApprovalQueue from '@/pages/ApprovalQueue';
import LeaveBalance from '@/pages/LeaveBalance';
import TeamCalendar from '@/pages/TeamCalendar';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      {/* Public, unauthenticated recovery flow (1-hour reset link). */}
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route element={<ProtectedRoute />}>
        {/* Force-change interstitial: standalone card, outside the app shell. */}
        <Route path="/change-password" element={<ChangePassword />} />

        {/* Authenticated app pages share the standard layout. */}
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />

          {/* Employee Records. Browsing the directory is limited to
              Admin/Manager; an Employee may still view/edit their own profile
              (others return 403 from the server, handled by the page). */}
          <Route element={<RequireRole roles={[Role.Admin, Role.Manager]} />}>
            <Route path="/directory" element={<Directory />} />
          </Route>
          <Route path="/employees/:id" element={<EmployeeProfile />} />
          <Route path="/employees/:id/edit" element={<EditEmployee />} />

          {/* AI Q&A Bot — chat is open to every authenticated user (auth-only on
              the server). Policy-doc upload below stays Admin-only. */}
          <Route path="/chat" element={<Chat />} />

          {/* Leave Management — self-service (all roles). */}
          <Route path="/leave/submit" element={<SubmitLeave />} />
          <Route path="/leave/mine" element={<MyLeave />} />
          {/* Team calendar — company-wide approved absences, visible to all
              roles (the server returns a name + type only). */}
          <Route path="/leave/calendar" element={<TeamCalendar />} />
          {/* Approval queue — manager/admin at the route; the decide endpoint
              additionally enforces record-level authority on the server. */}
          <Route element={<RequireRole roles={[Role.Admin, Role.Manager]} />}>
            <Route path="/leave/approvals" element={<ApprovalQueue />} />
          </Route>
          {/* Own balance (all roles); a named employee's balance is gated by the
              server (self / their manager / admin) — the page shows forbidden. */}
          <Route path="/leave/balance" element={<LeaveBalance />} />
          <Route path="/leave/balance/:employeeId" element={<LeaveBalance />} />

          <Route element={<RequireRole roles={[Role.Admin]} />}>
            <Route path="/admin/create-user" element={<CreateUser />} />
            <Route path="/admin/leave-types" element={<LeaveTypesConfig />} />
            <Route path="/admin/policy-docs" element={<PolicyDocs />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
