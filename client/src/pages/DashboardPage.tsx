import { useAuth } from '../context/AuthContext';
import { ManagerDashboardPage } from './ManagerDashboardPage';
import { MemberDashboardPage } from './MemberDashboardPage';

export function DashboardPage() {
  const { user } = useAuth();
  if (user?.role === 'MANAGER') {
    return <ManagerDashboardPage />;
  }
  return <MemberDashboardPage />;
}
