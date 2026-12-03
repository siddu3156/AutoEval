import { ReactNode } from 'react';
import Sidebar from './Sidebar';
import { User } from 'lucide-react';

interface LayoutProps {
  role: 'admin' | 'teacher';
  pageTitle: string;
  children: ReactNode;
}

export default function Layout({ role, pageTitle, children }: LayoutProps) {
  const userStr = localStorage.getItem('autoeval_user');
  const user = userStr ? JSON.parse(userStr) : null;

  return (
    <div className="app-layout">
      <Sidebar role={role} />
      <div className="main-content">
        <header className="topbar">
          <span className="topbar-title">{pageTitle}</span>
          <div className="topbar-user">
            <User size={16} />
            <span>{user?.name || (role === 'admin' ? 'Administrator' : 'Teacher')}</span>
          </div>
        </header>
        <main className="page-content">
          {children}
        </main>
      </div>
    </div>
  );
}
