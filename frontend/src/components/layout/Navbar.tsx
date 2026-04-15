import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, Settings, User } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { authApi } from '@/api/auth';
import { toast } from 'sonner';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const { user, logout, isAuthenticated } = useAuthStore();

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {}
    logout();
    toast.success('Logged out');
    navigate('/');
  };

  return (
    <nav className="bg-brand-dark text-white sticky top-0 z-50 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to={isAuthenticated() ? '/dashboard' : '/'} className="flex items-center gap-2">
            <span className="text-xl font-bold text-white">
              Hire<span className="text-brand-red">Mate</span>
            </span>
          </Link>

          {isAuthenticated() ? (
            <>
              {/* Desktop nav */}
              <div className="hidden md:flex items-center gap-6">
                <Link to="/dashboard" className="text-gray-300 hover:text-white transition-colors text-sm">
                  Dashboard
                </Link>
                <Link to="/session/setup" className="text-gray-300 hover:text-white transition-colors text-sm">
                  Practice
                </Link>
                <Link to="/benchmark" className="text-gray-300 hover:text-white transition-colors text-sm">
                  Benchmark
                </Link>
                <Link to="/referrals" className="text-gray-300 hover:text-white transition-colors text-sm">
                  Referrals
                </Link>
                <div className="flex items-center gap-2 ml-4">
                  <span className="text-sm text-gray-400">
                    {user?.full_name?.split(' ')[0] || user?.email?.split('@')[0]}
                  </span>
                  <Link to="/settings" aria-label="Settings" className="text-gray-300 hover:text-white">
                    <Settings size={18} />
                  </Link>
                  <button
                    onClick={handleLogout}
                    aria-label="Logout"
                    className="text-gray-300 hover:text-brand-red transition-colors"
                  >
                    <LogOut size={18} />
                  </button>
                </div>
              </div>

              {/* Mobile hamburger */}
              <button
                className="md:hidden text-gray-300 hover:text-white"
                onClick={() => setMobileOpen(!mobileOpen)}
                aria-label="Toggle menu"
              >
                {mobileOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-4">
              <Link to="/login" className="text-gray-300 hover:text-white text-sm transition-colors">
                Sign in
              </Link>
              <Link
                to="/register"
                className="bg-brand-red text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-600 transition-colors"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu */}
        {mobileOpen && isAuthenticated() && (
          <div className="md:hidden pb-4 space-y-2">
            {[
              { to: '/dashboard', label: 'Dashboard' },
              { to: '/session/setup', label: 'Practice' },
              { to: '/benchmark', label: 'Benchmark' },
              { to: '/referrals', label: 'Referrals' },
              { to: '/settings', label: 'Settings' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="block px-4 py-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-lg text-sm"
                onClick={() => setMobileOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            <button
              onClick={handleLogout}
              className="w-full text-left px-4 py-2 text-gray-300 hover:text-brand-red text-sm"
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
