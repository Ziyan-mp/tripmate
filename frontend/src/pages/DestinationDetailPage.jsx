import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Heart,
  Navigation,
  BookOpen,
  Landmark,
  Utensils,
  Info,
  Clock,
  Ticket,
  Calendar,
  ShoppingBag,
  Bus,
  Lightbulb,
  StickyNote,
  CheckSquare,
  Save,
} from 'lucide-react';
import { api, resolveImageUrl } from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';

const TABS = [
  { id: 'history', label: 'History', icon: BookOpen },
  { id: 'attractions', label: 'Attractions', icon: Landmark },
  { id: 'food', label: 'Food & Cafés', icon: Utensils },
  { id: 'info', label: 'Visitor Info', icon: Info },
];

export default function DestinationDetailPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const [dest, setDest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('history');
  const [note, setNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/destinations/${id}`)
      .then((data) => {
        setDest(data);
        setNote(data.personal_note || '');
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [id]);

  const toggleFav = async () => {
    if (!dest) return;
    try {
      if (dest.is_favourite) {
        await api.delete(`/favourites/${dest.id}`);
        setDest({ ...dest, is_favourite: false });
        showToast('Removed from favourites');
      } else {
        await api.post('/favourites', { destination_id: dest.id, personal_note: note });
        setDest({ ...dest, is_favourite: true });
        showToast('Saved to favourites!');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const saveNote = async () => {
    setSavingNote(true);
    try {
      await api.post('/favourites', { destination_id: dest.id, personal_note: note });
      setDest({ ...dest, is_favourite: true, personal_note: note });
      showToast('Personal note saved!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingNote(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading destination guide..." />;
  if (!dest) return <p className="text-center py-12 text-charcoal/70">Destination not found.</p>;

  const mapsUrl =
    dest.latitude && dest.longitude
      ? `https://www.google.com/maps/search/?api=1&query=${dest.latitude},${dest.longitude}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${dest.name} ${dest.city}`)}`;

  return (
    <div className="space-y-5 animate-fade-in">
      <Link
        to="/explore"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700 hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Explore
      </Link>

      {/* Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden shadow-card min-h-[260px] sm:min-h-[320px] flex flex-col justify-end text-white bg-forest-800">
        {dest.main_image && (
          <img
            src={resolveImageUrl(dest.main_image)}
            alt={dest.name}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
        <button
          onClick={toggleFav}
          className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/95 hover:bg-white flex items-center justify-center shadow-lg transition"
          aria-label="Favourite"
        >
          <Heart
            className={`w-5 h-5 ${dest.is_favourite ? 'fill-rose-500 text-rose-500' : 'text-charcoal'}`}
          />
        </button>

        <div className="relative z-10 p-6 sm:p-8">
          <div className="flex flex-wrap gap-2 mb-2">
            <span className="px-3 py-1 rounded-full bg-sunset-500 text-white text-xs font-bold">
              {dest.category}
            </span>
            {dest.established_year && (
              <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur text-white text-xs font-semibold">
                Est. {dest.established_year}
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold leading-tight">{dest.name}</h1>
          <p className="text-sm text-white/85 flex items-center gap-1.5 mt-1">
            <MapPin className="w-4 h-4 text-sunset-300" />
            {dest.city}, {dest.state}, {dest.country}
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2.5">
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-forest-700 hover:bg-forest-800 text-white text-xs font-bold shadow-soft transition"
        >
          <Navigation className="w-4 h-4" /> Navigate in Google Maps
        </a>
        <Link
          to="/attendance"
          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-sunset-500 hover:bg-sunset-600 text-white text-xs font-bold shadow-soft transition"
        >
          <CheckSquare className="w-4 h-4" /> Mark Attendance Here
        </Link>
      </div>

      {/* Section Tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-bold border transition ${
              tab === t.id
                ? 'bg-forest-700 text-white border-forest-700 shadow-soft'
                : 'bg-white text-charcoal/75 border-forest-100 hover:border-forest-300'
            }`}
          >
            <t.icon className="w-3.5 h-3.5" /> {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'history' && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-forest-100 shadow-soft space-y-4">
            <div>
              <h3 className="text-base font-bold text-forest-800 mb-1.5">Historical Background</h3>
              <p className="text-sm text-charcoal/80 leading-relaxed">
                {dest.history || dest.short_description || 'No historical notes added yet. Coordinators can edit this destination.'}
              </p>
            </div>
            {dest.historical_importance && (
              <div className="pt-3 border-t border-forest-50">
                <h4 className="text-sm font-bold text-charcoal mb-1">Historical Importance</h4>
                <p className="text-sm text-charcoal/75 leading-relaxed">{dest.historical_importance}</p>
              </div>
            )}
            {dest.cultural_significance && (
              <div className="pt-3 border-t border-forest-50">
                <h4 className="text-sm font-bold text-charcoal mb-1">Cultural Significance</h4>
                <p className="text-sm text-charcoal/75 leading-relaxed">{dest.cultural_significance}</p>
              </div>
            )}
            {dest.interesting_facts && (
              <div className="p-4 rounded-2xl bg-sunset-50/80 border border-sunset-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-sunset-600 mb-1">
                  Interesting Facts
                </h4>
                <p className="text-sm text-charcoal/80">{dest.interesting_facts}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'attractions' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(dest.attractions || []).length === 0 ? (
            <div className="sm:col-span-2 bg-white rounded-3xl p-6 text-center text-sm text-charcoal/60 border border-forest-100">
              No nearby attractions listed yet. Coordinators can add spots in the dashboard.
            </div>
          ) : (
            dest.attractions.map((a) => (
              <div
                key={a.id}
                className="bg-white rounded-2xl p-5 border border-forest-100 shadow-soft space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-bold text-charcoal">{a.name}</h4>
                  {a.category && (
                    <span className="px-2 py-0.5 rounded-full bg-forest-50 text-forest-700 text-[10px] font-bold shrink-0">
                      {a.category}
                    </span>
                  )}
                </div>
                {a.description && <p className="text-xs sm:text-sm text-charcoal/70">{a.description}</p>}
                {a.location && (
                  <p className="text-xs text-forest-700 font-medium flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-sunset-500" /> {a.location}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'food' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(dest.food_spots || []).length === 0 ? (
            <div className="sm:col-span-2 bg-white rounded-3xl p-6 text-center text-sm text-charcoal/60 border border-forest-100">
              No food spots listed yet. Coordinators can add local recommendations!
            </div>
          ) : (
            dest.food_spots.map((f) => (
              <div
                key={f.id}
                className="bg-white rounded-2xl p-5 border border-forest-100 shadow-soft space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-bold text-charcoal">{f.name}</h4>
                  {f.price_range && (
                    <span className="px-2.5 py-0.5 rounded-full bg-sunset-50 text-sunset-600 text-[11px] font-bold shrink-0">
                      {f.price_range}
                    </span>
                  )}
                </div>
                {f.specialty && (
                  <p className="text-xs font-semibold text-forest-700">
                    Must Try: {f.specialty} {f.spot_type ? `· ${f.spot_type}` : ''}
                  </p>
                )}
                {f.description && <p className="text-xs sm:text-sm text-charcoal/70">{f.description}</p>}
                {f.address && (
                  <p className="text-xs text-charcoal/60 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-forest-600" /> {f.address}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'info' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {[
            { label: 'Opening Hours', val: dest.opening_hours, icon: Clock },
            { label: 'Entry Fees', val: dest.entry_fee, icon: Ticket },
            { label: 'Best Time to Visit', val: dest.best_time_to_visit, icon: Calendar },
            { label: 'Local Transport', val: dest.local_transport, icon: Bus },
            { label: 'Nearby Shopping', val: dest.shopping_areas, icon: ShoppingBag },
            { label: 'Visitor Rules', val: dest.visitor_rules, icon: Info },
            { label: 'Helpful Tips', val: dest.tips, icon: Lightbulb },
          ]
            .filter((item) => item.val)
            .map((item) => (
              <div
                key={item.label}
                className="bg-white rounded-2xl p-4 border border-forest-100 shadow-soft flex gap-3"
              >
                <div className="w-9 h-9 rounded-xl bg-forest-50 text-forest-700 flex items-center justify-center shrink-0">
                  <item.icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-charcoal/60 uppercase tracking-wider">{item.label}</p>
                  <p className="text-sm text-charcoal mt-0.5">{item.val}</p>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* Personal Notes */}
      <div className="bg-white rounded-3xl p-5 border border-forest-100 shadow-soft space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-forest-800">
          <StickyNote className="w-4 h-4 text-sunset-500" /> My Personal Notes
        </div>
        <textarea
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Jot down souvenirs to buy, photo spots, or notes from the industrial visit..."
          className="w-full px-4 py-3 rounded-2xl bg-cream/60 border border-forest-200 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600"
        />
        <button
          onClick={saveNote}
          disabled={savingNote}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-forest-700 text-white text-xs font-semibold hover:bg-forest-800 transition"
        >
          <Save className="w-3.5 h-3.5" /> {savingNote ? 'Saving...' : 'Save Note'}
        </button>
      </div>
    </div>
  );
}
