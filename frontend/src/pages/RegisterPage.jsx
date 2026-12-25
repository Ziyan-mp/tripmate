import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, ArrowLeft, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    register_number: '',
    department: 'Computer Science & Engineering',
    class_year: '3rd Year',
    phone: '',
    joining_code: 'IV2026CS',
    password: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await register({
        ...form,
        password: form.password || undefined,
      });
      showToast(`Registration successful! Welcome, ${res.user.name}.`);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center p-5 sm:p-8">
      <div className="w-full max-w-lg bg-white rounded-3xl p-7 sm:p-9 shadow-card border border-forest-100">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-forest-700 flex items-center justify-center text-white">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-none text-forest-800">TripMate</h1>
              <p className="text-xs text-charcoal/60 mt-0.5">Student Registration</p>
            </div>
          </div>
          <Link
            to="/login"
            className="text-xs font-semibold text-forest-700 hover:underline flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
          </Link>
        </div>

        <h2 className="text-2xl font-bold text-charcoal mb-1">Join your IV trip</h2>
        <p className="text-sm text-charcoal/65 mb-6">
          Enter your details and the joining code shared by your coordinator.
          <span className="block text-xs mt-1 text-forest-700">
            Demo trip code: <strong>IV2026CS</strong>
          </span>
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-charcoal/80 mb-1.5">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your full name"
                className="w-full px-4 py-2.5 rounded-xl border border-forest-200/80 bg-cream/50 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal/80 mb-1.5">
                Register Number <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.register_number}
                onChange={(e) => setForm({ ...form, register_number: e.target.value })}
                placeholder="e.g., CS23045"
                className="w-full px-4 py-2.5 rounded-xl border border-forest-200/80 bg-cream/50 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-forest-600 focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-charcoal/80 mb-1.5">Department</label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-forest-200/80 bg-cream/50 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal/80 mb-1.5">Class / Year</label>
              <select
                value={form.class_year}
                onChange={(e) => setForm({ ...form, class_year: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-forest-200/80 bg-cream/50 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600 focus:bg-white"
              >
                <option>1st Year</option>
                <option>2nd Year</option>
                <option>3rd Year</option>
                <option>4th Year</option>
                <option>PG / M.Tech</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-charcoal/80 mb-1.5">
                Phone <span className="text-charcoal/40 font-normal">(optional)</span>
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 ..."
                className="w-full px-4 py-2.5 rounded-xl border border-forest-200/80 bg-cream/50 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal/80 mb-1.5">
                Trip Joining Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.joining_code}
                onChange={(e) => setForm({ ...form, joining_code: e.target.value })}
                placeholder="IV2026CS"
                className="w-full px-4 py-2.5 rounded-xl border border-forest-200/80 bg-cream/50 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-forest-600 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal/80 mb-1.5">
              Password <span className="text-charcoal/40 font-normal">(optional)</span>
            </label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Leave blank for simple register-number login"
              className="w-full px-4 py-2.5 rounded-xl border border-forest-200/80 bg-cream/50 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600 focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-forest-700 hover:bg-forest-800 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-soft transition"
          >
            <UserPlus className="w-4 h-4" />
            {submitting ? 'Registering...' : 'Join Trip'}
          </button>
        </form>
      </div>
    </div>
  );
}
