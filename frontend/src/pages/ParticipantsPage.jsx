import { useEffect, useState } from 'react';
import { Users, Search, Bus, Phone } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function ParticipantsPage() {
  const { activeTripId } = useAuth();
  const [participants, setParticipants] = useState([]);
  const [buses, setBuses] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedBus, setSelectedBus] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeTripId) return;
    setLoading(true);
    Promise.all([
      api.get(`/trips/${activeTripId}/participants`),
      api.get(`/trips/${activeTripId}/buses`),
    ])
      .then(([p, b]) => {
        setParticipants(p);
        setBuses(b);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [activeTripId]);

  const filtered = participants.filter((p) => {
    const matchBus = selectedBus === 'all' || String(p.bus_id) === selectedBus;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q || p.name.toLowerCase().includes(q) || p.register_number.toLowerCase().includes(q);
    return matchBus && matchQ;
  });

  if (loading) return <LoadingSpinner label="Loading participants..." />;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-charcoal">Participants</h2>
          <p className="text-sm text-charcoal/65">{participants.length} students enrolled in this IV trip</p>
        </div>
      </div>

      {/* Bus Filter Pills */}
      {buses.length > 0 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setSelectedBus('all')}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold border transition ${
              selectedBus === 'all'
                ? 'bg-forest-700 text-white border-forest-700'
                : 'bg-white text-charcoal/75 border-forest-100'
            }`}
          >
            All Buses ({participants.length})
          </button>
          {buses.map((b) => (
            <button
              key={b.id}
              onClick={() => setSelectedBus(String(b.id))}
              className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition ${
                selectedBus === String(b.id)
                  ? 'bg-forest-700 text-white border-forest-700'
                  : 'bg-white text-charcoal/75 border-forest-100'
              }`}
            >
              <Bus className="w-3.5 h-3.5" /> {b.bus_name} ({b.assigned_count})
            </button>
          ))}
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-charcoal/45 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by student name or register number..."
          className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-forest-100 text-sm shadow-soft focus:outline-none focus:ring-2 focus:ring-forest-600"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Users} title="No participants found" description="Try a different search or bus filter." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="bg-white rounded-2xl p-4 border border-forest-100 shadow-soft flex items-center gap-3.5"
            >
              <div className="w-11 h-11 rounded-full bg-forest-700 text-white font-bold text-sm flex items-center justify-center shrink-0">
                {p.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sm text-charcoal truncate">{p.name}</p>
                <p className="text-xs text-forest-700 font-semibold">{p.register_number}</p>
                <p className="text-[11px] text-charcoal/60 truncate">
                  {p.department} {p.class_year ? `· ${p.class_year}` : ''}
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                  {p.bus_name && (
                    <span className="px-2 py-0.5 rounded-full bg-sunset-50 text-sunset-600 text-[10px] font-bold">
                      {p.bus_name.split('–')[0].trim()}
                    </span>
                  )}
                  {p.phone && (
                    <a
                      href={`tel:${p.phone}`}
                      className="text-[11px] text-charcoal/60 hover:text-forest-700 inline-flex items-center gap-1"
                    >
                      <Phone className="w-3 h-3" /> Call
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
