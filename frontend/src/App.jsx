import React from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import ReviewPage from './pages/ReviewPage';
import CategoryTrends from './pages/CategoryTrends';
import CardTrends from './pages/CardTrends';
import {
  LayoutDashboard,
  Layers,
  Wallet,
  PieChart,
  Settings,
  LogOut,
  Search,
  HelpCircle,
  Bell,
  Clock,
  User,
  Menu
} from 'lucide-react';

function App() {
  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
    { icon: Layers, label: 'Review', path: '/review' },
    { icon: Wallet, label: 'Finance', path: '/card-trends' },
    { icon: PieChart, label: 'Visualize', path: '/category-trends' },
  ];

  const secondaryNavItems = [
    { icon: Settings, label: 'Settings', path: '/settings' },
  ];

  const bottomItems = [
    { icon: Clock, label: 'Recents', path: '/recents' },
    { icon: User, label: 'Account', path: '/account' },
    { icon: Settings, label: 'Settings', path: '/settings' },
  ];

  return (
    <Router>
      <div className="flex h-screen bg-background text-text-primary overflow-hidden">

        {/* Sidebar */}
        <aside className="w-64 flex flex-col border-r border-white/5 bg-[#0D1017] flex-shrink-0">
          <div className="p-6">
            <div className="flex items-center gap-3 text-lg font-bold">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent-primary to-accent-secondary flex items-center justify-center">
                <div className="w-4 h-4 bg-white/20 rounded-sm rotate-45"></div>
              </div>
              <span>Project Radium</span>
            </div>
          </div>

          <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto">
            {navItems.map((item) => (
              <NavLink
                key={item.label}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${isActive
                    ? 'bg-accent-primary/10 text-accent-primary'
                    : 'text-text-secondary hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                <item.icon size={20} className="stroke-[1.5px]" />
                <span className="font-medium">{item.label}</span>
              </NavLink>
            ))}

            <div className="pt-6 pb-2">
              <div className="h-px bg-white/5 mx-4" />
            </div>

            {secondaryNavItems.map((item, idx) => (
              <NavLink
                key={`${item.label}-${idx}`}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${isActive
                    ? 'bg-accent-primary/10 text-accent-primary'
                    : 'text-text-secondary hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                <item.icon size={20} className="stroke-[1.5px]" />
                <span className="font-medium">{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="p-4 border-t border-white/5 space-y-1">
            {bottomItems.map((item, idx) => (
              <NavLink
                key={`${item.label}-${idx}`}
                to={item.path}
                className="flex items-center gap-3 px-4 py-2 text-text-muted hover:text-white transition-colors text-sm"
              >
                <item.icon size={18} className="stroke-[1.5px]" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

          {/* Global Header Search/Icons */}
          <header className="h-16 flex items-center justify-end px-8 gap-5 flex-shrink-0">
            <button className="text-text-muted hover:text-white transition-colors">
              <Search size={20} className="stroke-[1.5px]" />
            </button>
            <button className="text-text-muted hover:text-white transition-colors">
              <HelpCircle size={20} className="stroke-[1.5px]" />
            </button>
            <button className="text-text-muted hover:text-white transition-colors relative">
              <Bell size={20} className="stroke-[1.5px]" />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-accent-pink rounded-full border border-[#0B0E14]" />
            </button>
            <div className="w-8 h-8 rounded-full bg-accent-primary/20 flex items-center justify-center text-accent-primary text-xs font-bold border border-accent-primary/50">
              SR
            </div>
          </header>

          <main className="flex-1 overflow-x-hidden overflow-y-auto p-8 pt-2">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/category-trends" element={<CategoryTrends />} />
              <Route path="/card-trends" element={<CardTrends />} />
              <Route path="/review" element={<ReviewPage />} />
            </Routes>
          </main>
        </div>
      </div>
    </Router>
  );
}

export default App;
