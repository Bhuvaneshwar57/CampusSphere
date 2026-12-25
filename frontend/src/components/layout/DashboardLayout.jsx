import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  Building2,
  Calendar,
  CalendarCheck,
  CheckCheck,
  CheckSquare,
  ClipboardCheck,
  ClipboardList,
  Clock,
  FileBarChart,
  FileCheck2,
  FileText,
  FolderOpen,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Library,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  UserCheck,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import Logo from '../common/Logo';
import GlobalSearchModal from './GlobalSearchModal';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNotifications } from '../../context/NotificationContext';
import { getAuthorizedFileUrl } from '../../services/api';

const MENUS = {
  student: [
    { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
    { label: 'My Profile', to: '/student/profile', icon: UserCircle },
    { label: 'My Subjects', to: '/student/subjects', icon: BookOpen },
    { label: 'Attendance', to: '/student/attendance', icon: CalendarCheck },
    { label: 'Timetable', to: '/student/timetable', icon: Clock },
    { label: 'Study Materials', to: '/student/materials', icon: FolderOpen },
    { label: 'Assignments', to: '/student/assignments', icon: ClipboardList },
    { label: 'Online Quizzes', to: '/student/quizzes', icon: HelpCircle },
    { label: 'Internal Marks', to: '/student/internal-marks', icon: Award },
    { label: 'Examination Results', to: '/student/results', icon: GraduationCap },
    { label: 'Academic Progress', to: '/student/progress', icon: TrendingUp },
    { label: 'Announcements', to: '/student/announcements', icon: Megaphone },
    { label: 'Messages', to: '/student/messages', icon: MessageSquare },
    { label: 'Events', to: '/student/events', icon: Calendar },
    { label: 'Library', to: '/student/library', icon: Library },
    { label: 'Feedback', to: '/student/feedback', icon: FileCheck2 },
    { label: 'Study Planner', to: '/student/planner', icon: CheckSquare },
    { label: 'AI Study Assistant', to: '/student/ai-assistant', icon: Sparkles },
    { label: 'Settings', to: '/student/settings', icon: Settings },
  ],
  professor: [
    { label: 'Dashboard', to: '/professor/dashboard', icon: LayoutDashboard },
    { label: 'My Profile', to: '/professor/profile', icon: UserCircle },
    { label: 'My Classes', to: '/professor/classes', icon: Users },
    { label: 'My Subjects', to: '/professor/subjects', icon: BookOpen },
    { label: 'Student List', to: '/professor/students', icon: GraduationCap },
    { label: 'Attendance Management', to: '/professor/attendance', icon: CalendarCheck },
    { label: 'Study Materials', to: '/professor/materials', icon: FolderOpen },
    { label: 'Assignments', to: '/professor/assignments', icon: ClipboardList },
    { label: 'Assignment Evaluation', to: '/professor/evaluations', icon: ClipboardCheck },
    { label: 'Internal Marks', to: '/professor/marks', icon: Award },
    { label: 'Quizzes', to: '/professor/quizzes', icon: HelpCircle },
    { label: 'Timetable', to: '/professor/timetable', icon: Clock },
    { label: 'Announcements', to: '/professor/announcements', icon: Megaphone },
    { label: 'Student Messages', to: '/professor/messages', icon: MessageSquare },
    { label: 'Reports', to: '/professor/reports', icon: FileBarChart },
    { label: 'Settings', to: '/professor/settings', icon: Settings },
  ],
  hod: [
    { label: 'Dashboard', to: '/hod/dashboard', icon: LayoutDashboard },
    { label: 'Department Overview', to: '/hod/overview', icon: Building2 },
    { label: 'Student Management', to: '/hod/students', icon: GraduationCap },
    { label: 'Professor Management', to: '/hod/professors', icon: UserCheck },
    { label: 'Subject Management', to: '/hod/subjects', icon: BookMarked },
    { label: 'Semester and Section', to: '/hod/sections', icon: BookOpen },
    { label: 'Attendance Reports', to: '/hod/attendance-reports', icon: CalendarCheck },
    { label: 'Academic Performance', to: '/hod/performance', icon: BarChart3 },
    { label: 'Timetable Management', to: '/hod/timetables', icon: Clock },
    { label: 'Examination Monitoring', to: '/hod/exams', icon: FileText },
    { label: 'Assignment Monitoring', to: '/hod/assignments', icon: ClipboardList },
    { label: 'Faculty Workload', to: '/hod/workload', icon: TrendingUp },
    { label: 'Announcements', to: '/hod/announcements', icon: Megaphone },
    { label: 'Approval Requests', to: '/hod/approvals', icon: CheckCheck },
    { label: 'Department Reports', to: '/hod/reports', icon: FileBarChart },
    { label: 'Settings', to: '/hod/settings', icon: Settings },
  ],
  super_admin: [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'User Management', to: '/admin/users', icon: Users },
    { label: 'Academic Setup', to: '/admin/structure', icon: Building2 },
    { label: 'Announcements', to: '/admin/announcements', icon: Megaphone },
    { label: 'Audit Logs', to: '/admin/audit-logs', icon: ShieldCheck },
    { label: 'My Profile', to: '/admin/profile', icon: UserCircle },
    { label: 'Settings', to: '/admin/settings', icon: Settings },
  ],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const navItems = MENUS[user?.role] || [];
  const initials = (user?.full_name || 'CS')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900">
      <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5 dark:border-slate-800">
        <Logo />
        <button
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 py-3">
        <div className="rounded-xl bg-gradient-to-r from-brand-50 to-accent-50 px-3.5 py-2.5 dark:from-brand-950/60 dark:to-purple-950/50">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700 dark:text-brand-300">
            {user?.role_display || user?.role}
          </p>
          <p className="truncate text-xs font-medium text-slate-600 dark:text-slate-300">
            {user?.usn || user?.prof_faculty_id || user?.hod_faculty_id || user?.username}
            {user?.department_code ? ` • ${user.department_code}` : ''}
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-brand-600 to-accent-600 text-white shadow-sm shadow-brand-600/20'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-100 p-3 dark:border-slate-800">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 lg:block dark:border-slate-800">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-slate-200 dark:border-slate-800">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur md:px-6 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-500 transition hover:border-brand-300 hover:bg-white sm:w-72 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-400"
            >
              <Search className="h-4 w-4 text-slate-400" />
              <span className="hidden sm:inline">Search subjects, notes, tasks...</span>
              <span className="sm:hidden">Search</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">Notifications</span>
                    {unreadCount > 0 && (
                      <button onClick={markAllRead} className="text-xs font-semibold text-brand-600 hover:underline">
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <p className="p-6 text-center text-xs text-slate-400">You&apos;re all caught up!</p>
                    ) : (
                      notifications.slice(0, 12).map((n) => (
                        <button
                          key={n.id}
                          onClick={async () => {
                            if (!n.is_read) await markRead(n.id);
                            setNotifOpen(false);
                            if (n.link) navigate(n.link);
                          }}
                          className={`flex w-full flex-col gap-1 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                            !n.is_read ? 'bg-brand-50/40 dark:bg-brand-950/20' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900 dark:text-white">{n.title}</span>
                            {!n.is_read && <span className="h-2 w-2 shrink-0 rounded-full bg-brand-600" />}
                          </div>
                          <span className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{n.message}</span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile chip */}
            <button
              onClick={() => navigate(`/${user?.role === 'super_admin' ? 'admin' : user?.role}/profile`)}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 py-1.5 pl-1.5 pr-3 transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              {user?.avatar_url ? (
                <img
                  src={getAuthorizedFileUrl(user.avatar_url)}
                  alt={user.full_name}
                  className="h-7 w-7 rounded-lg object-cover"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-brand-600 to-accent-600 text-xs font-bold text-white">
                  {initials}
                </div>
              )}
              <div className="hidden text-left sm:block">
                <p className="text-xs font-semibold leading-none text-slate-900 dark:text-white">{user?.full_name}</p>
                <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">{user?.role_display}</p>
              </div>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
