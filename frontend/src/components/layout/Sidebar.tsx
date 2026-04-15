import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Play, BarChart3, Users, Settings, Trophy,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/session/setup', icon: Play, label: 'Practice' },
  { to: '/benchmark', icon: Trophy, label: 'Benchmark' },
  { to: '/referrals', icon: Users, label: 'Referrals' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function Sidebar() {
  return (
    <aside className="hidden lg:flex flex-col w-56 bg-white border-r border-border min-h-screen pt-6">
      <nav className="flex-1 px-3 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-red-50 text-brand-red'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-brand-dark'
              )
            }
          >
            <item.icon size={18} />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
