import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, ArrowRight, ShieldCheck, UserCheck, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    register_number: '',
    joining_code: 'IV2026CS',
    password: '',
  });
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await login({
        name: form.name,
        register_number: form.register_number,
        joining_code: form.joining_code || undefined,
        password: form.password || undefined,
      });
      showToast(`Welcome back, ${res.user.name}!`);
      navigate(res.user.role === 'coordinator' ? '/coordinator' : '/');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const quickFillStudent = () => {
    setForm({
      name: 'Ziyan MP',
      register_number: 'CS23002',
      joining_code: 'IV2026CS',
      password: '',
    });
    setError('');
  };

  const quickFillCoordinator = () => {
    setForm({
      name: 'Prof. Rajesh Nair',
      register_number: 'COORD01',
      joining_code: '',
      password: '',
    });
    setError('');
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col lg:flex-row">
      {/* Left Hero Panel */}
      <div className="relative lg:w-1/2 bg-forest-700 text-white p-8 sm:p-12 flex flex-col justify-between overflow-hidden min-h-[260px]">
        <img
          src="https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1400&q=80"
          alt="Heritage travel"
          className="absolute inset-0 w-full h-full object-cover opacity-25"
        />
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-sunset-500 flex items-center justify-center shadow-lg">
            <MapPin className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight leading-none">TripMate</h1>
            <p className="text-xs text-white/80 mt-0.5">College Industrial Visit Companion</p>
          </div>
        </div>

        <div className="relative z-10 mt-10 lg:mt-0">
          <span className="inline-block px-3 py-1 rounded-full bg-sunset-500/25 border border-sunset-400/40 text-sunset-300 text-xs font-semibold mb-4">
            Simple · Mobile-First · Offline Ready
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold leading-tight mb-3">
            Every IV memory, stop, and roll call in one place.
          </h2>
          <p className="text-sm sm:text-base text-white/80 max-w-md leading-relaxed">
            Check day-wise itineraries, mark attendance for yourself and friends at every stop,
            discover verified history & local food spots, and view your route on an interactive map.
          </p>
        </div>

        <div className="relative z-10 hidden lg:flex items-center gap-6 text-xs text-white/70">
          <span>✓ Bulk Friend Attendance</span>
          <span>✓ Offline Itinerary</span>
          <span>✓ Interactive Route Map</span>
        </div>
      </div>

      {/* Right Login Card */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white rounded-3xl p-7 sm:p-9 shadow-card border border-forest-100">
          <h2 className="text-2xl font-bold text-charcoal mb-1">Welcome aboard</h2>
          <p className="text-sm text-charcoal/65 mb-6">
            Sign in with your Register Number and Trip Joining Code.
          </p>

          {/* Quick Demo Helpers */}
          <div className="mb-5 p-3.5 rounded-2xl bg-forest-50/80 border border-forest-100">
            <p className="text-[11px] font-semibold text-forest-800 uppercase tracking-wider mb-2">
              Quick Demo Credentials (Sample Data)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={quickFillStudent}
                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white border border-forest-200 text-xs font-semibold text-forest-700 hover:bg-forest-100/60 transition"
              >
                <UserCheck className="w-3.5 h-3.5" /> Student Demo
              </button>
              <button
                type="button"
                onClick={quickFillCoordinator}
                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white border border-sunset-300 text-xs font-semibold text-sunset-600 hover:bg-sunset-50 transition"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Coordinator
              </button>
            </div>
            <p className="text-[11px] text-charcoal/60 mt-2">
              Coordinator demo ID: <code className="font-semibold">COORD01</code> (password: <code className="font-semibold">admin123</code>) · Joining code: <code className="font-semibold">IV2026CS</code>
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-charcoal/80 mb-1.5">
                Student / Coordinator Name
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Ziyan MP"
                className="w-full px-4 py-2.5 rounded-xl border border-forest-200/80 bg-cream/50 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600 focus:bg-white transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal/80 mb-1.5">
                Register Number / ID <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.register_number}
                onChange={(e) => setForm({ ...form, register_number: e.target.value })}
                placeholder="e.g., CS23002"
                className="w-full px-4 py-2.5 rounded-xl border border-forest-200/80 bg-cream/50 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-forest-600 focus:bg-white transition"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-charcoal/80 mb-1.5">
                  Trip Joining Code
                </label>
                <input
                  type="text"
                  value={form.joining_code}
                  onChange={(e) => setForm({ ...form, joining_code: e.target.value })}
                  placeholder="IV2026CS"
                  className="w-full px-4 py-2.5 rounded-xl border border-forest-200/80 bg-cream/50 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-forest-600 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal/80 mb-1.5">
                  Password <span className="text-charcoal/40 font-normal">(optional for students)</span>
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="••••••"
                    className="w-full px-4 py-2.5 pr-10 rounded-xl border border-forest-200/80 bg-cream/50 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600 focus:bg-white transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal/45 hover:text-charcoal"
                    aria-label="Toggle password"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-forest-700 hover:bg-forest-800 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-soft transition"
            >
              {submitting ? 'Signing in...' : 'Enter TripMate'}
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <p className="text-center text-sm text-charcoal/65 mt-6">
            New to the trip?{' '}
            <Link to="/register" className="text-forest-700 font-semibold hover:underline">
              Register as Student
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
