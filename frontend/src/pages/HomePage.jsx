import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  CheckSquare,
  Compass,
  Users,
  Map,
  Camera,
  Megaphone,
  Clock,
  MapPin,
  ChevronRight,
  Sparkles,
  CheckCircle2,
  PhoneCall,
} from 'lucide-react';
import { api, cacheLoad, cacheSave, resolveImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function HomePage() {
  const { activeTripId, user, refreshMe } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (!activeTripId) {
      setLoading(false);
      return;
    }
    let mounted = true;
    setLoading(true);
    api
      .get(`/trips/${activeTripId}/dashboard`)
      .then((res) => {
        if (!mounted) return;
        setData(res);
        cacheSave(`dashboard_${activeTripId}`, res);
      })
      .catch(() => {
        if (!mounted) return;
        const cached = cacheLoad(`dashboard_${activeTripId}`);
        if (cached) setData(cached);
      })
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [activeTripId]);

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setJoining(true);
    try {
      await api.post('/trips/join', { joining_code: joinCode.trim() });
      await refreshMe();
    } catch {} finally {
      setJoining(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading your trip dashboard..." />;

  if (!activeTripId || !data) {
    return (
      <EmptyState
        icon={MapPin}
        title="No active trip joined yet"
        description="Enter your trip joining code (try IV2026CS for the sample IV trip) to access itinerary, attendance, and destinations."
        action={
          <form onSubmit={handleJoin} className="flex gap-2 w-full max-w-xs">
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              placeholder="Joining Code"
              className="flex-1 px-4 py-2 rounded-xl border border-forest-200 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-forest-600"
            />
            <button
              disabled={joining}
              className="px-4 py-2 rounded-xl bg-forest-700 text-white text-sm font-semibold"
            >
              Join
            </button>
          </form>
        }
      />
    );
  }

  const { trip, stats, next_destination, next_activity, latest_announcement } = data;
  const coverImg =
    resolveImageUrl(trip.cover_image) ||
    'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1400&q=80';

  const quickActions = [
    { to: '/itinerary', label: 'Itinerary', desc: `${stats.days} days plan`, icon: CalendarDays, color: 'bg-forest-50 text-forest-700' },
    { to: '/attendance', label: 'Mark Attendance', desc: 'Self & friends', icon: CheckSquare, color: 'bg-sunset-50 text-sunset-600' },
    { to: '/explore', label: 'Explore Places', desc: 'History & food', icon: Compass, color: 'bg-emerald-50 text-emerald-700' },
    { to: '/participants', label: 'Participants', desc: `${stats.participants} students`, icon: Users, color: 'bg-sky-50 text-sky-700' },
    { to: '/map', label: 'Trip Map', desc: 'Route & pins', icon: Map, color: 'bg-amber-50 text-amber-700' },
    { to: '/memories', label: 'Memories', desc: `${stats.memories} photos`, icon: Camera, color: 'bg-rose-50 text-rose-700' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Greeting */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-forest-600">
            Hello, {user?.name?.split(' ')[0]} 👋
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-charcoal">Your IV Companion</h2>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${
            trip.status === 'ongoing'
              ? 'bg-emerald-100 text-emerald-800'
              : trip.status === 'completed'
              ? 'bg-forest-100 text-forest-800'
              : 'bg-sunset-100 text-sunset-600'
          }`}
        >
          ● {trip.status}
        </span>
      </div>

      {/* Hero Cover Card */}
      <div className="relative rounded-3xl overflow-hidden shadow-card min-h-[220px] sm:min-h-[250px] flex flex-col justify-end text-white">
        <img src={coverImg} alt={trip.trip_name} className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-900/95 via-forest-900/55 to-forest-900/20" />
        <div className="relative z-10 p-5 sm:p-8">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="px-2.5 py-1 rounded-full bg-white/20 backdrop-blur text-[11px] font-semibold">
              {trip.department}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-sunset-500/90 text-[11px] font-semibold">
              Code: {trip.joining_code}
            </span>
          </div>
          <h3 className="text-2xl sm:text-3xl font-bold leading-tight">{trip.trip_name}</h3>
          <p className="text-xs sm:text-sm text-white/85 mt-1">{trip.college_name}</p>
          <div className="flex flex-wrap items-center gap-4 text-xs text-white/90 mt-3">
            <span className="flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5 text-sunset-300" />
              {trip.start_date} to {trip.end_date}
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-sunset-300" />
              {stats.participants} Participants
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-sunset-300" />
              {stats.destinations} Destinations
            </span>
          </div>
        </div>
      </div>

      {/* Trip Status Banner: Countdown / Ongoing Progress / Completed */}
      {trip.status === 'upcoming' && stats.days_until_start >= 0 && (
        <div className="bg-sunset-50 border border-sunset-200 rounded-2xl p-4 sm:p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-sunset-500 text-white flex flex-col items-center justify-center shrink-0">
            <span className="text-lg font-bold leading-none">{stats.days_until_start}</span>
            <span className="text-[9px] uppercase font-semibold">days</span>
          </div>
          <div>
            <p className="font-bold text-charcoal text-sm sm:text-base">Countdown to Departure</p>
            <p className="text-xs text-charcoal/70">Pack smart and review your itinerary and emergency contacts before leaving.</p>
          </div>
        </div>
      )}

      {trip.status === 'completed' && (
        <div className="bg-forest-50 border border-forest-200 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-8 h-8 text-forest-700 shrink-0" />
            <div>
              <p className="font-bold text-forest-900">Trip Completed!</p>
              <p className="text-xs text-charcoal/70">Relive memories or download the final attendance summary.</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link to="/memories" className="px-3.5 py-2 rounded-xl bg-forest-700 text-white text-xs font-semibold">
              View Memories
            </Link>
            <Link to="/attendance" className="px-3.5 py-2 rounded-xl bg-white border border-forest-200 text-forest-700 text-xs font-semibold">
              Attendance Report
            </Link>
          </div>
        </div>
      )}

      {trip.status === 'ongoing' && (
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-forest-100 shadow-soft">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-forest-800 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-sunset-500" /> Trip Progress
            </span>
            <span className="text-xs font-bold text-forest-700">
              {stats.completed_activities}/{stats.total_activities} activities ({stats.progress_percent}%)
            </span>
          </div>
          <div className="h-2.5 bg-forest-50 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-forest-700 to-sunset-500 rounded-full transition-all duration-500"
              style={{ width: `${stats.progress_percent}%` }}
            />
          </div>
        </div>
      )}

      {/* Latest Announcement */}
      {latest_announcement && (
        <Link
          to="/announcements"
          className="block bg-white rounded-2xl p-4 border-l-4 border-sunset-500 border-y border-r border-forest-100 shadow-soft hover:shadow-card transition"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-sunset-50 text-sunset-600 flex items-center justify-center shrink-0 mt-0.5">
              <Megaphone className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-[10px] uppercase font-bold tracking-wider text-sunset-600">
                  Latest Announcement
                </span>
                {latest_announcement.priority === 'urgent' && (
                  <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-bold">
                    Urgent
                  </span>
                )}
              </div>
              <p className="text-sm font-bold text-charcoal truncate">{latest_announcement.title}</p>
              <p className="text-xs text-charcoal/70 line-clamp-2 mt-0.5">{latest_announcement.message}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-charcoal/40 shrink-0 mt-2" />
          </div>
        </Link>
      )}

      {/* Quick Actions Grid */}
      <div>
        <h3 className="text-base font-bold text-charcoal mb-3">Quick Actions</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {quickActions.map((qa) => (
            <Link
              key={qa.to}
              to={qa.to}
              className="bg-white rounded-2xl p-4 border border-forest-100 shadow-soft hover:shadow-card hover:-translate-y-0.5 transition flex flex-col gap-2.5"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${qa.color}`}>
                <qa.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-charcoal leading-tight">{qa.label}</p>
                <p className="text-xs text-charcoal/60 mt-0.5">{qa.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Next Destination & Next Activity */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {next_destination && (
          <Link
            to={`/explore/${next_destination.id}`}
            className="bg-white rounded-3xl overflow-hidden border border-forest-100 shadow-soft hover:shadow-card transition flex flex-col"
          >
            <div className="relative h-36 bg-forest-100">
              {next_destination.main_image && (
                <img
                  src={resolveImageUrl(next_destination.main_image)}
                  alt={next_destination.name}
                  className="w-full h-full object-cover"
                />
              )}
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-forest-800/85 text-white text-[11px] font-semibold">
                Next Destination · Day {next_destination.day_number}
              </span>
            </div>
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h4 className="font-bold text-charcoal text-sm sm:text-base truncate">
                  {next_destination.name}
                </h4>
                <p className="text-xs text-charcoal/65">
                  {next_destination.city}, {next_destination.state} · {next_destination.category}
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-forest-700 shrink-0" />
            </div>
          </Link>
        )}

        {next_activity && (
          <Link
            to="/itinerary"
            className="bg-white rounded-3xl p-5 border border-forest-100 shadow-soft hover:shadow-card transition flex flex-col justify-between"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sunset-50 text-sunset-600 text-[11px] font-semibold mb-3">
                <Clock className="w-3.5 h-3.5" /> Up Next · Day {next_activity.day_number}
              </span>
              <h4 className="text-lg font-bold text-charcoal">{next_activity.title}</h4>
              <p className="text-sm text-forest-700 font-semibold mt-1">
                {next_activity.start_time}
                {next_activity.end_time ? ` – ${next_activity.end_time}` : ''}
              </p>
              {next_activity.location && (
                <p className="text-xs text-charcoal/65 mt-2 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-sunset-500" /> {next_activity.location}
                </p>
              )}
            </div>
            <div className="mt-4 pt-3 border-t border-forest-50 flex items-center justify-between text-xs font-semibold text-forest-700">
              <span>View full schedule</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </Link>
        )}
      </div>

      {/* Offline Emergency Shortcut */}
      <Link
        to="/emergency"
        className="flex items-center justify-between gap-3 bg-forest-700 text-white rounded-2xl p-4 shadow-soft hover:bg-forest-800 transition"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <PhoneCall className="w-5 h-5 text-sunset-300" />
          </div>
          <div>
            <p className="font-bold text-sm">Emergency Contacts & Hotel Info</p>
            <p className="text-xs text-white/75">Available offline anytime during the trip</p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-white/70" />
      </Link>
    </div>
  );
}
