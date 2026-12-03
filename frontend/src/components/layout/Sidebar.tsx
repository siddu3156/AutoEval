import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, BookOpen, Upload, FileSearch,
  BarChart2, Settings, LogOut, PlusCircle, ClipboardList,
  History, User, ChevronRight
} from 'lucide-react';

interface SidebarProps {
  role: 'admin' | 'teacher';
}

const adminLinks = [
  { to: '/admin',          icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/teachers', icon: Users,            label: 'Teachers' },
  { to: '/admin/exams',    icon: BookOpen,         label: 'Examinations' },
  { to: '/admin/history',  icon: History,          label: 'Evaluation History' },
  { to: '/admin/reports',  icon: BarChart2,        label: 'Reports' },
  { to: '/admin/settings', icon: Settings,         label: 'Settings' },
];

const teacherLinks = [
  { to: '/teacher',                   icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/teacher/examinations/new',  icon: PlusCircle,      label: 'Create Examination' },
  { to: '/teacher/examinations',      icon: BookOpen,        label: 'My Examinations' },
  { to: '/teacher/upload',            icon: Upload,          label: 'Upload Answer Sheets' },
  { to: '/teacher/ocr-review',        icon: FileSearch,      label: 'OCR Review' },
  { to: '/teacher/history',           icon: History,         label: 'Evaluation History' },
  { to: '/teacher/reports',           icon: BarChart2,       label: 'Reports' },
  { to: '/teacher/profile',           icon: User,            label: 'Profile' },
];

export default function Sidebar({ role }: SidebarProps) {
  const navigate = useNavigate();
  const links = role === 'admin' ? adminLinks : teacherLinks;

  const handleLogout = () => {
    localStorage.removeItem('autoeval_user');
    navigate('/');
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        Auto<span>Eval</span>
      </div>
      <nav className="sidebar-nav">
        <div className="sidebar-section">Menu</div>
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/admin' || to === '/teacher'}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <Icon size={16} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <button className="sidebar-link" onClick={handleLogout} style={{ color: 'rgba(255,255,255,0.7)' }}>
          <LogOut size={16} />
          Logout
        </button>
      </div>
    </aside>
  );
}
