import { BrowserRouter, Routes, Route, Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { 
  LayoutDashboard, 
  Timer, 
  BookOpen, 
  GraduationCap, 
  Calendar, 
  BarChart3, 
  LogOut, 
  Activity, 
  Menu, 
  X,
  Bell
} from 'lucide-react';

import { useStore } from './store/useStore';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Pomodoro from './pages/Pomodoro';
import Subjects from './pages/Subjects';
import Exams from './pages/Exams';
import CalendarPage from './pages/Calendar';
import Analytics from './pages/Analytics';

// Initialize React Query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// Configure Axios
axios.defaults.baseURL = '';
axios.interceptors.request.use((config) => {
  const token = useStore.getState().token;
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// App Router Layout
function AppLayout() {
  const { user, setUser, logout } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    // Fetch profile if we have token but no user profile
    const fetchProfile = async () => {
      try {
        const response = await axios.get('/api/auth/profile');
        setUser(response.data);
      } catch (err) {
        console.error('Failed to load profile, logging out');
        logout();
        navigate('/login');
      }
    };
    fetchProfile();
  }, [setUser, logout, navigate]);

  if (!user) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-50 text-indigo-600">
        <Activity className="h-10 w-10 animate-pulse mr-2" />
        <span className="text-xl font-semibold">StudyRhythm loading...</span>
      </div>
    );
  }

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Pomodoro Timer', path: '/pomodoro', icon: Timer },
    { name: 'Subject Manager', path: '/subjects', icon: BookOpen },
    { name: 'Exam Tracker', path: '/exams', icon: GraduationCap },
    { name: 'Planner & Calendar', path: '/calendar', icon: Calendar },
    { name: 'Advanced Analytics', path: '/analytics', icon: BarChart3 },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-700">
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex flex-col w-64 glass-panel border-r border-slate-200 p-6 space-y-6 shrink-0">
        {/* Logo */}
        <div className="flex items-center space-x-2 text-indigo-600">
          <Activity className="h-8 w-8 animate-pulse glow-text-indigo" />
          <span className="text-2xl font-extrabold tracking-wider font-outfit text-slate-900">StudyRhythm</span>
        </div>

        {/* User Card */}
        <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 flex items-center space-x-3">
          <div className="h-10 w-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg shadow-sm">
            {user.name.charAt(0)}
          </div>
          <div className="overflow-hidden">
            <h4 className="font-semibold text-sm truncate text-slate-800">{user.name}</h4>
            <div className="flex items-center space-x-1.5 mt-0.5">
              <div className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
              <span className="text-xs text-slate-500">AH Score: {user.academicHealthScore || 100}</span>
            </div>
          </div>
        </div>

        {/* Nav list */}
        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                  isActive 
                    ? 'bg-gradient-to-r from-indigo-50 to-purple-50 text-indigo-700 border-l-2 border-indigo-600 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100/60'
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? 'text-indigo-600' : ''}`} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer Log Out */}
        <button
          onClick={() => { logout(); navigate('/login'); }}
          className="flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium text-red-600 hover:text-red-500 hover:bg-red-50 transition-colors w-full"
        >
          <LogOut className="h-5 w-5" />
          <span>Log Out</span>
        </button>
      </aside>

      {/* Mobile Header */}
      <div className="flex flex-col flex-1 min-w-0">
        <header className="md:hidden flex items-center justify-between p-4 glass-panel border-b border-slate-200 z-10">
          <div className="flex items-center space-x-2 text-indigo-600">
            <Activity className="h-6 w-6 animate-pulse" />
            <span className="text-xl font-bold font-outfit text-slate-900">StudyRhythm</span>
          </div>
          <button onClick={() => setMobileMenuOpen(true)} className="p-1 hover:bg-slate-100 rounded-lg">
            <Menu className="h-6 w-6 text-slate-500" />
          </button>
        </header>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 bg-white/95 backdrop-blur-md z-50 p-6 flex flex-col space-y-6 md:hidden">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-indigo-600">
                <Activity className="h-7 w-7" />
                <span className="text-2xl font-bold font-outfit text-slate-900">StudyRhythm</span>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} className="p-1 hover:bg-slate-100 rounded-lg">
                <X className="h-6 w-6 text-slate-500" />
              </button>
            </div>

            <nav className="flex-1 space-y-2 py-4">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center space-x-3 px-4 py-3 rounded-lg text-base font-medium ${
                      isActive 
                        ? 'bg-indigo-50 text-indigo-700 border-l-4 border-indigo-600' 
                        : 'text-slate-500 hover:bg-slate-100/60'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>

            <button
              onClick={() => { logout(); navigate('/login'); }}
              className="flex items-center space-x-3 px-4 py-3 rounded-lg text-base font-medium text-red-600 hover:bg-red-50 transition-colors w-full"
            >
              <LogOut className="h-5 w-5" />
              <span>Log Out</span>
            </button>
          </div>
        )}

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/pomodoro" element={<Pomodoro />} />
            <Route path="/subjects" element={<Subjects />} />
            <Route path="/exams" element={<Exams />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

// Router Guard
const ProtectedRoute = ({ children }: { children: React.ReactElement }) => {
  const token = useStore((state) => state.token);
  return token ? children : <Navigate to="/login" replace />;
};

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
