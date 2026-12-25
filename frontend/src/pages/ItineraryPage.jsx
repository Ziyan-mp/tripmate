import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  Clock,
  MapPin,
  CheckCircle2,
  Circle,
  Bus,
  Utensils,
  Hotel,
  Building2,
  Camera,
  Plus,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { api, cacheLoad, cacheSave } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const TYPE_META = {
  travel: { icon: Bus, color: 'bg-sky-50 text-sky-700 border-sky-200', label: 'Travel' },
  meal: { icon: Utensils, color: 'bg-amber-50 text-amber-700 border-amber-200', label: 'Meal' },
  hotel: { icon: Hotel, color: 'bg-indigo-50 text-indigo-700 border-indigo-200', label: 'Stay' },
  visit: { icon: Building2, color: 'bg-forest-50 text-forest-700 border-forest-200', label: 'IV Visit' },
  sightseeing: { icon: Camera, color: 'bg-sunset-50 text-sunset-600 border-sunset-200', label: 'Sightseeing' },
};

export default function ItineraryPage() {
  const { activeTripId, isCoordinator } = useAuth();
  const { showToast } = useToast();
  const [days, setDays] = useState([]);
  const [selectedDayNum, setSelectedDayNum] = useState(1);
  const [loading, setLoading] = useState(true);
  const [offlineMode, setOfflineMode] = useState(false);
  const [showAddActivity, setShowAddActivity] = useState(false);
  const [actForm, setActForm] = useState({
    title: '',
    start_time: '09:00 AM',
    end_time: '10:00 AM',
    location: '',
    description: '',
    activity_type: 'visit',
  });

  const loadItinerary = async () => {
    if (!activeTripId) return;
    try {
      const data = await api.get(`/trips/${activeTripId}/itinerary`);
      setDays(data);
      cacheSave(`itinerary_${activeTripId}`, data);
      setOfflineMode(false);
      if (data.length && !data.some((d) => d.day_number === selectedDayNum)) {
        setSelectedDayNum(data[0].day_number);
      }
    } catch {
      const cached = cacheLoad(`itinerary_${activeTripId}`, []);
      setDays(cached);
      setOfflineMode(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItinerary();
  }, [activeTripId]);

  const currentDay = days.find((d) => d.day_number === selectedDayNum) || days[0];

  const toggleCompleted = async (act) => {
    if (!isCoordinator) return;
    try {
      await api.put(`/itinerary/activities/${act.id}`, { is_completed: !act.is_completed });
      showToast(act.is_completed ? 'Marked as upcoming' : 'Activity marked complete');
      loadItinerary();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddActivity = async (e) => {
    e.preventDefault();
    if (!currentDay) return;
    try {
      await api.post('/itinerary/activities', {
        itinerary_day_id: currentDay.id,
        ...actForm,
        sort_order: (currentDay.activities?.length || 0) + 1,
      });
      showToast('Activity added to schedule!');
      setShowAddActivity(false);
      setActForm({ title: '', start_time: '09:00 AM', end_time: '10:00 AM', location: '', description: '', activity_type: 'visit' });
      loadItinerary();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteActivity = async (id) => {
    if (!window.confirm('Remove this activity?')) return;
    try {
      await api.delete(`/itinerary/activities/${id}`);
      showToast('Activity deleted');
      loadItinerary();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading itinerary..." />;

  if (!days.length) {
    return (
      <EmptyState
        icon={CalendarDays}
        title="No itinerary created yet"
        description={
          isCoordinator
            ? 'Go to the Coordinator Panel to add itinerary days and activities.'
            : 'Your trip coordinator has not published the schedule yet.'
        }
        action={
          isCoordinator && (
            <Link to="/coordinator" className="px-4 py-2 rounded-xl bg-forest-700 text-white text-sm font-semibold">
              Open Coordinator Panel
            </Link>
          )
        }
      />
    );
  }

  // First uncompleted activity in the day is highlighted as current
  const firstUncompletedId = currentDay?.activities?.find((a) => !a.is_completed)?.id;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-charcoal">Trip Itinerary</h2>
          <p className="text-sm text-charcoal/65">Day-wise schedule for your Industrial Visit</p>
        </div>
        {offlineMode && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
            <WifiOff className="w-3.5 h-3.5" /> Offline Copy
          </span>
        )}
        {isCoordinator && currentDay && (
          <button
            onClick={() => setShowAddActivity(!showAddActivity)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-forest-700 hover:bg-forest-800 text-white text-xs font-semibold shadow-soft transition"
          >
            <Plus className="w-4 h-4" /> Add Activity
          </button>
        )}
      </div>

      {/* Day Selection Tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {days.map((day) => {
          const active = day.day_number === currentDay?.day_number;
          return (
            <button
              key={day.id}
              onClick={() => setSelectedDayNum(day.day_number)}
              className={`shrink-0 px-4 py-2.5 rounded-2xl text-left transition border ${
                active
                  ? 'bg-forest-700 text-white border-forest-700 shadow-soft'
                  : 'bg-white text-charcoal border-forest-100 hover:border-forest-300'
              }`}
            >
              <p className="text-xs font-bold leading-none">Day {day.day_number}</p>
              <p className={`text-[11px] mt-1 ${active ? 'text-white/80' : 'text-charcoal/55'}`}>
                {day.date}
              </p>
            </button>
          );
        })}
      </div>

      {/* Day Header Card */}
      {currentDay && (
        <div className="bg-white rounded-3xl p-5 border border-forest-100 shadow-soft">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-sunset-600">
                Day {currentDay.day_number} · {currentDay.date}
              </span>
              <h3 className="text-xl font-bold text-charcoal mt-0.5">{currentDay.title}</h3>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-xs">
            {currentDay.starting_location && (
              <div className="flex items-center gap-2 bg-cream rounded-xl p-2.5">
                <MapPin className="w-4 h-4 text-forest-700 shrink-0" />
                <span>
                  <strong>Start:</strong> {currentDay.starting_location}
                </span>
              </div>
            )}
            {currentDay.accommodation && (
              <div className="flex items-center gap-2 bg-cream rounded-xl p-2.5">
                <Hotel className="w-4 h-4 text-sunset-500 shrink-0" />
                <span>
                  <strong>Stay:</strong> {currentDay.accommodation}
                </span>
              </div>
            )}
          </div>
          {currentDay.travel_details && (
            <p className="text-xs text-charcoal/70 mt-3 flex items-center gap-1.5">
              <Bus className="w-3.5 h-3.5 text-forest-600" /> {currentDay.travel_details}
            </p>
          )}
          {currentDay.notes && (
            <div className="mt-3 p-3 rounded-xl bg-sunset-50/80 border border-sunset-100 text-xs text-charcoal/80">
              <strong>Note:</strong> {currentDay.notes}
            </div>
          )}
        </div>
      )}

      {/* Inline Add Activity Form for Coordinators */}
      {isCoordinator && showAddActivity && (
        <form
          onSubmit={handleAddActivity}
          className="bg-white rounded-3xl p-5 border-2 border-forest-200 shadow-card space-y-3"
        >
          <h4 className="font-bold text-sm text-forest-800">
            Add Activity to Day {currentDay?.day_number}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              placeholder="Activity title"
              value={actForm.title}
              onChange={(e) => setActForm({ ...actForm, title: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm"
            />
            <select
              value={actForm.activity_type}
              onChange={(e) => setActForm({ ...actForm, activity_type: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm"
            >
              <option value="visit">Industrial Visit</option>
              <option value="travel">Travel</option>
              <option value="meal">Meal Break</option>
              <option value="sightseeing">Sightseeing</option>
              <option value="hotel">Hotel / Stay</option>
            </select>
            <input
              required
              placeholder="Start time (e.g., 10:00 AM)"
              value={actForm.start_time}
              onChange={(e) => setActForm({ ...actForm, start_time: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm"
            />
            <input
              placeholder="End time (e.g., 12:30 PM)"
              value={actForm.end_time}
              onChange={(e) => setActForm({ ...actForm, end_time: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm"
            />
            <input
              placeholder="Location"
              value={actForm.location}
              onChange={(e) => setActForm({ ...actForm, location: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm sm:col-span-2"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Description"
            value={actForm.description}
            onChange={(e) => setActForm({ ...actForm, description: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-forest-200 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddActivity(false)}
              className="px-4 py-2 rounded-xl border border-forest-200 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-forest-700 text-white text-xs font-semibold"
            >
              Save Activity
            </button>
          </div>
        </form>
      )}

      {/* Vertical Timeline */}
      <div className="relative pl-6 sm:pl-8 space-y-4 before:content-[''] before:absolute before:left-[11px] sm:before:left-[15px] before:top-3 before:bottom-3 before:w-0.5 before:bg-forest-200">
        {(currentDay?.activities || []).map((act) => {
          const meta = TYPE_META[act.activity_type] || TYPE_META.visit;
          const Icon = meta.icon;
          const isCurrent = act.id === firstUncompletedId;
          return (
            <div key={act.id} className="relative">
              {/* Timeline dot */}
              <button
                type="button"
                onClick={() => toggleCompleted(act)}
                disabled={!isCoordinator}
                title={isCoordinator ? 'Click to toggle completed' : ''}
                className={`absolute -left-[25px] sm:-left-[29px] top-4 w-6 h-6 rounded-full flex items-center justify-center bg-cream ${
                  isCoordinator ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                {act.is_completed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : isCurrent ? (
                  <span className="w-4 h-4 rounded-full bg-sunset-500 ring-4 ring-sunset-100" />
                ) : (
                  <Circle className="w-4 h-4 text-forest-300 fill-white" />
                )}
              </button>

              <div
                className={`bg-white rounded-2xl p-4 sm:p-5 border transition shadow-soft ${
                  isCurrent
                    ? 'border-sunset-400 ring-2 ring-sunset-100'
                    : act.is_completed
                    ? 'border-emerald-100 opacity-85'
                    : 'border-forest-100'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-forest-700">
                    <Clock className="w-3.5 h-3.5 text-sunset-500" />
                    {act.start_time}
                    {act.end_time ? ` – ${act.end_time}` : ''}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {isCurrent && (
                      <span className="px-2 py-0.5 rounded-full bg-sunset-500 text-white text-[10px] font-bold">
                        Current / Next
                      </span>
                    )}
                    {act.is_completed && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                        Done
                      </span>
                    )}
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${meta.color}`}>
                      <Icon className="w-3 h-3" /> {meta.label}
                    </span>
                    {isCoordinator && (
                      <button
                        onClick={() => handleDeleteActivity(act.id)}
                        className="p-1 text-red-400 hover:text-red-600"
                        title="Delete activity"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <h4 className="text-base font-bold text-charcoal">{act.title}</h4>
                {act.description && <p className="text-xs sm:text-sm text-charcoal/70 mt-1">{act.description}</p>}

                <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
                  {act.location && (
                    <span className="text-xs text-charcoal/60 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-forest-600" /> {act.location}
                    </span>
                  )}
                  {act.destination_id && (
                    <Link
                      to={`/explore/${act.destination_id}`}
                      className="text-xs font-semibold text-forest-700 hover:underline"
                    >
                      Explore destination →
                    </Link>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
