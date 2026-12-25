import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Save,
  LogOut,
  Heart,
  ShieldCheck,
  MapPin,
  Wallet,
  PhoneCall,
  Users,
  Camera,
  Map,
} from 'lucide-react';
import { api, resolveImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function ProfilePage() {
  const { user, trips, activeTripId, setActiveTripId, isCoordinator, logout, refreshMe } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: user?.name || '',
    department: user?.department || '',
    class_year: user?.class_year || '',
    phone: user?.phone || '',
  });
  const [saving, setSaving] = useState(false);
  const [favourites, setFavourites] = useState([]);

  useEffect(() => {
    setForm({
      name: user?.name || '',
      department: user?.department || '',
      class_year: user?.class_year || '',
      phone: user?.phone || '',
    });
    api
      .get('/favourites')
      .then((res) => setFavourites(res))
      .catch(() => {});
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/auth/profile', form);
      await refreshMe();
      showToast('Profile updated!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="bg-forest-700 text-white rounded-3xl p-6 shadow-card flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-sunset-500 flex items-center justify-center text-2xl font-bold shadow">
            {user?.name?.charAt(0)?.toUpperCase() || 'S'}
          </div>
          <div>
            <h2 className="text-xl font-bold">{user?.name}</h2>
            <p className="text-xs text-white/80">
              {user?.register_number} · {isCoordinator ? 'Trip Coordinator' : 'Student'}
            </p>
            <p className="text-xs text-sunset-300 mt-0.5">{user?.department}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5 transition"
        >
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </div>

      {/* Mobile Extra Shortcuts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 lg:hidden">
        {[
          { to: '/map', label: 'Route Map', icon: Map },
          { to: '/participants', label: 'Participants', icon: Users },
          { to: '/memories', label: 'Memories', icon: Camera },
          { to: '/expenses', label: 'Expenses', icon: Wallet },
          { to: '/emergency', label: 'Emergency', icon: PhoneCall },
          ...(isCoordinator ? [{ to: '/coordinator', label: 'Coordinator', icon: ShieldCheck }] : []),
        ].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="bg-white rounded-2xl p-3 border border-forest-100 shadow-soft flex items-center gap-2 text-xs font-semibold text-forest-800"
          >
            <item.icon className="w-4 h-4 text-sunset-500 shrink-0" />
            <span>{item.label}</span>
          </Link>
        ))}
      </div>

      {/* Active Trip Switcher */}
      {trips.length > 0 && (
        <div className="bg-white rounded-3xl p-5 border border-forest-100 shadow-soft">
          <h3 className="text-sm font-bold text-forest-800 flex items-center gap-2 mb-2.5">
            <MapPin className="w-4 h-4 text-sunset-500" /> Your Trips
          </h3>
          <div className="space-y-2">
            {trips.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setActiveTripId(t.id);
                  showToast(`Switched to ${t.trip_name}`);
                }}
                className={`w-full text-left p-3 rounded-2xl border transition flex items-center justify-between ${
                  t.id === activeTripId
                    ? 'bg-forest-50 border-forest-600'
                    : 'bg-cream/40 border-forest-100 hover:border-forest-300'
                }`}
              >
                <div>
                  <p className="text-sm font-bold text-charcoal">{t.trip_name}</p>
                  <p className="text-[11px] text-charcoal/60">
                    Code: {t.joining_code} · {t.start_date}
                  </p>
                </div>
                {t.id === activeTripId && (
                  <span className="px-2.5 py-0.5 rounded-full bg-forest-700 text-white text-[10px] font-bold">
                    Active
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Edit Profile Form */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-3xl p-5 border border-forest-100 shadow-soft space-y-4"
      >
        <h3 className="text-sm font-bold text-forest-800 flex items-center gap-2">
          <User className="w-4 h-4 text-sunset-500" /> Edit Profile
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-charcoal/70 mb-1">Full Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-forest-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal/70 mb-1">Department</label>
            <input
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-forest-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal/70 mb-1">Class / Year</label>
            <input
              value={form.class_year}
              onChange={(e) => setForm({ ...form, class_year: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-forest-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal/70 mb-1">Phone</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-forest-200 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-forest-700 hover:bg-forest-800 text-white text-xs font-bold flex items-center gap-1.5 transition"
        >
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>

      {/* Favourite Destinations */}
      <div className="bg-white rounded-3xl p-5 border border-forest-100 shadow-soft space-y-3">
        <h3 className="text-sm font-bold text-forest-800 flex items-center gap-2">
          <Heart className="w-4 h-4 text-rose-500" /> Saved Favourite Destinations
        </h3>
        {favourites.length === 0 ? (
          <p className="text-xs text-charcoal/60">Tap the heart icon on any destination to save it here.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {favourites.map((f) => (
              <Link
                key={f.id}
                to={`/explore/${f.id}`}
                className="flex items-center gap-3 p-2.5 rounded-2xl border border-forest-100 hover:bg-cream transition"
              >
                {f.main_image && (
                  <img
                    src={resolveImageUrl(f.main_image)}
                    alt={f.name}
                    className="w-12 h-12 rounded-xl object-cover shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-bold text-charcoal truncate">{f.name}</p>
                  <p className="text-[11px] text-charcoal/60">{f.city}, {f.state}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
