import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Home,
  CalendarDays,
  Compass,
  CheckSquare,
  User,
  Map,
  Users,
  Megaphone,
  Camera,
  PhoneCall,
  ShieldCheck,
  LogOut,
  MapPin,
  Wallet,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import InstallPrompt from '../components/InstallPrompt';

const MOBILE_TABS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/itinerary', label: 'Itinerary', icon: CalendarDays },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/attendance', label: 'Attendance', icon: CheckSquare },
  { to: '/profile', label: 'Profile', icon: User },
];

const DESKTOP_NAV = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/itinerary', label: 'Itinerary', icon: CalendarDays },
  { to: '/attendance', label: 'Attendance', icon: CheckSquare },
  { to: '/explore', label: 'Explore Places', icon: Compass },
  { to: '/map', label: 'Trip Route Map', icon: Map },
  { to: '/participants', label: 'Participants', icon: Users },
  { to: '/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/memories', label: 'Memories', icon: Camera },
  { to: '/expenses', label: 'Expenses & Packing', icon: Wallet },
  { to: '/emergency', label: 'Emergency Info', icon: PhoneCall },
];

export default function AppLayout() {
  const { user, trips, activeTrip, setActiveTripId, isCoordinator, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 lg:fixed lg:inset-y-0 bg-forest-700 text-white shadow-xl z-30">
        <div className="px-6 pt-6 pb-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-sunset-500 flex items-center justify-center shadow-md shrink-0">
            <MapPin className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight leading-none">TripMate</h1>
            <p className="text-[11px] text-white/70 mt-1">College IV Companion</p>
          </div>
        </div>

        {/* Active Trip Switcher */}
        {trips.length > 0 && (
          <div className="px-5 mb-3">
            <label className="block text-[10px] uppercase tracking-wider text-white/60 mb-1.5 font-semibold">
              Active Trip
            </label>
            <div className="relative">
              <select
                value={activeTrip?.id || ''}
                onChange={(e) => setActiveTripId(Number(e.target.value))}
                className="w-full appearance-none bg-forest-800/80 border border-white/15 rounded-xl px-3.5 py-2.5 pr-9 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-sunset-400"
              >
                {trips.map((t) => (
                  <option key={t.id} value={t.id} className="text-charcoal bg-white">
                    {t.trip_name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-white/70 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5 no-scrollbar">
          {DESKTOP_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-white text-forest-800 shadow-sm'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          ))}

          {isCoordinator && (
            <div className="pt-3 mt-3 border-t border-white/15">
              <NavLink
                to="/coordinator"
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                    isActive
                      ? 'bg-sunset-500 text-white shadow-md'
                      : 'bg-sunset-500/20 text-sunset-300 hover:bg-sunset-500/30'
                  }`
                }
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Coordinator Panel</span>
              </NavLink>
            </div>
          )}
        </nav>

        {/* User Footer */}
        <div className="p-4 border-t border-white/15">
          <NavLink
            to="/profile"
            className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/10 transition mb-2"
          >
            <div className="w-9 h-9 rounded-full bg-sunset-500/90 text-white font-bold text-sm flex items-center justify-center shrink-0">
              {user?.name?.charAt(0)?.toUpperCase() || 'S'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold truncate leading-tight">{user?.name}</p>
              <p className="text-[11px] text-white/65 truncate">
                {user?.register_number} · {isCoordinator ? 'Coordinator' : 'Student'}
              </p>
            </div>
          </NavLink>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold text-white/80 hover:text-white hover:bg-white/10 transition"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-forest-700 text-white px-4 py-3 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-sunset-500 flex items-center justify-center shrink-0">
            <MapPin className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold leading-none">TripMate</h1>
            <p className="text-[11px] text-white/75 truncate max-w-[175px]">
              {activeTrip?.trip_name || 'Select a trip'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <NavLink
            to="/announcements"
            className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 transition"
            aria-label="Announcements"
          >
            <Megaphone className="w-4 h-4" />
          </NavLink>
          <NavLink
            to="/emergency"
            className="w-9 h-9 rounded-xl bg-sunset-500/90 flex items-center justify-center hover:bg-sunset-600 transition"
            aria-label="Emergency Info"
          >
            <PhoneCall className="w-4 h-4" />
          </NavLink>
          {isCoordinator && (
            <NavLink
              to="/coordinator"
              className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center hover:bg-white/25 transition"
              aria-label="Coordinator Panel"
            >
              <ShieldCheck className="w-4 h-4 text-sunset-300" />
            </NavLink>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-72 min-w-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-24 lg:pb-10">
          <InstallPrompt />
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation (5 Tabs) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-forest-100 shadow-[0_-4px_20px_rgba(23,76,60,0.08)] pb-safe">
        <div className="grid grid-cols-5 h-16">
          {MOBILE_TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition ${
                  isActive ? 'text-forest-700' : 'text-charcoal/50 hover:text-forest-600'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div
                    className={`w-10 h-7 rounded-full flex items-center justify-center transition ${
                      isActive ? 'bg-forest-50 text-forest-700' : ''
                    }`}
                  >
                    <tab.icon className="w-5 h-5" strokeWidth={isActive ? 2.4 : 1.9} />
                  </div>
                  <span>{tab.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
