import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Plus,
  Trash2,
  Users,
  MapPin,
  CalendarDays,
  CheckSquare,
  Upload,
  PhoneCall,
  Briefcase,
  Utensils,
  Landmark,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';

const TABS = [
  { id: 'overview', label: 'Overview', icon: ShieldCheck },
  { id: 'trips', label: 'Trips', icon: Briefcase },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'itinerary', label: 'Itinerary', icon: CalendarDays },
  { id: 'destinations', label: 'Destinations', icon: MapPin },
  { id: 'emergency', label: 'Emergency', icon: PhoneCall },
];

export default function CoordinatorPage() {
  const { activeTripId, setActiveTripId, isCoordinator, refreshMe } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [trips, setTrips] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [buses, setBuses] = useState([]);
  const [days, setDays] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Forms
  const [tripForm, setTripForm] = useState({
    trip_name: '',
    college_name: '',
    department: 'Computer Science',
    start_date: '2026-12-26',
    end_date: '2026-12-28',
    joining_code: '',
    status: 'upcoming',
    hotel_name: '',
    hotel_address: '',
  });
  const [stuForm, setStuForm] = useState({
    name: '',
    register_number: '',
    department: '',
    class_year: '3rd Year',
    phone: '',
    bus_id: '',
  });
  const [dayForm, setDayForm] = useState({
    day_number: 4,
    date: '2026-12-29',
    title: '',
    starting_location: '',
    accommodation: '',
  });
  const [actForm, setActForm] = useState({
    itinerary_day_id: '',
    title: '',
    start_time: '09:00 AM',
    end_time: '10:30 AM',
    location: '',
    activity_type: 'visit',
    description: '',
  });
  const [destForm, setDestForm] = useState({
    name: '',
    city: '',
    state: '',
    category: 'Tourist Spot',
    latitude: '',
    longitude: '',
    short_description: '',
    history: '',
    opening_hours: '',
    entry_fee: '',
    main_image: '',
    day_number: 1,
    visit_order: 1,
  });
  const [extraTargetDest, setExtraTargetDest] = useState('');
  const [attrForm, setAttrForm] = useState({ name: '', description: '', location: '', category: 'Landmark' });
  const [foodForm, setFoodForm] = useState({ name: '', specialty: '', price_range: '', address: '', spot_type: 'Restaurant' });
  const [contactForm, setContactForm] = useState({ name: '', phone: '', contact_type: 'Coordinator', notes: '' });

  const loadAll = async () => {
    if (!isCoordinator) {
      setLoading(false);
      return;
    }
    try {
      const [st, tr] = await Promise.all([api.get('/coordinator/stats'), api.get('/trips')]);
      setStats(st);
      setTrips(tr);
      const tid = activeTripId || tr[0]?.id;
      if (tid) {
        const [p, b, it, ds, ec] = await Promise.all([
          api.get(`/trips/${tid}/participants`),
          api.get(`/trips/${tid}/buses`),
          api.get(`/trips/${tid}/itinerary`),
          api.get(`/destinations?trip_id=${tid}`),
          api.get(`/trips/${tid}/emergency-contacts`),
        ]);
        setParticipants(p);
        setBuses(b);
        setDays(it);
        setDestinations(ds);
        setContacts(ec.contacts || []);
        if (it.length && !actForm.itinerary_day_id) {
          setActForm((prev) => ({ ...prev, itinerary_day_id: String(it[0].id) }));
        }
        if (ds.length && !extraTargetDest) {
          setExtraTargetDest(String(ds[0].id));
        }
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [activeTripId, isCoordinator]);

  if (!isCoordinator) {
    return (
      <div className="bg-white rounded-3xl p-8 text-center border border-forest-100 shadow-soft">
        <ShieldCheck className="w-12 h-12 text-forest-300 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-charcoal">Coordinator Access Only</h2>
        <p className="text-sm text-charcoal/65 mt-1">
          Sign in with a coordinator account (demo: <code>COORD01</code> / <code>admin123</code>) to manage trips, students, and itineraries.
        </p>
      </div>
    );
  }

  if (loading) return <LoadingSpinner label="Loading coordinator dashboard..." />;

  const handleCreateTrip = async (e) => {
    e.preventDefault();
    try {
      const created = await api.post('/trips', tripForm);
      showToast(`Trip "${created.trip_name}" created!`);
      setTripForm({ ...tripForm, trip_name: '', joining_code: '', hotel_name: '', hotel_address: '' });
      setActiveTripId(created.id);
      await refreshMe();
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleUpdateTripStatus = async (tripId, status) => {
    try {
      await api.put(`/trips/${tripId}`, { status });
      showToast(`Trip status updated to ${status}`);
      loadAll();
      refreshMe();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteTrip = async (tripId) => {
    if (!window.confirm('Delete this entire trip and all its records?')) return;
    try {
      await api.delete(`/trips/${tripId}`);
      showToast('Trip deleted');
      await refreshMe();
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/trips/${activeTripId}/participants`, {
        ...stuForm,
        bus_id: stuForm.bus_id ? Number(stuForm.bus_id) : null,
      });
      showToast('Student added!');
      setStuForm({ name: '', register_number: '', department: '', class_year: '3rd Year', phone: '', bus_id: '' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCsvImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await api.post(`/trips/${activeTripId}/participants/import-csv`, fd);
      showToast(res.message);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
    e.target.value = '';
  };

  const handleRemoveStudent = async (participantId) => {
    if (!window.confirm('Remove student from this trip?')) return;
    try {
      await api.delete(`/participants/${participantId}`);
      showToast('Student removed');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddDay = async (e) => {
    e.preventDefault();
    try {
      await api.post('/itinerary/days', { trip_id: activeTripId, ...dayForm, day_number: Number(dayForm.day_number) });
      showToast('Itinerary day added!');
      setDayForm({ ...dayForm, day_number: Number(dayForm.day_number) + 1, title: '' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddActivity = async (e) => {
    e.preventDefault();
    try {
      await api.post('/itinerary/activities', {
        ...actForm,
        itinerary_day_id: Number(actForm.itinerary_day_id),
      });
      showToast('Activity added!');
      setActForm({ ...actForm, title: '', location: '', description: '' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateDest = async (e) => {
    e.preventDefault();
    try {
      await api.post('/destinations', {
        ...destForm,
        trip_id: activeTripId,
        latitude: destForm.latitude ? Number(destForm.latitude) : null,
        longitude: destForm.longitude ? Number(destForm.longitude) : null,
        day_number: Number(destForm.day_number || 1),
        visit_order: Number(destForm.visit_order || destinations.length + 1),
      });
      showToast('Destination added to trip!');
      setDestForm({
        name: '',
        city: '',
        state: '',
        category: 'Tourist Spot',
        latitude: '',
        longitude: '',
        short_description: '',
        history: '',
        opening_hours: '',
        entry_fee: '',
        main_image: '',
        day_number: 1,
        visit_order: destinations.length + 2,
      });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddAttraction = async (e) => {
    e.preventDefault();
    if (!extraTargetDest) return;
    try {
      await api.post(`/destinations/${extraTargetDest}/attractions`, attrForm);
      showToast('Attraction added!');
      setAttrForm({ name: '', description: '', location: '', category: 'Landmark' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddFood = async (e) => {
    e.preventDefault();
    if (!extraTargetDest) return;
    try {
      await api.post(`/destinations/${extraTargetDest}/food-spots`, foodForm);
      showToast('Food spot added!');
      setFoodForm({ name: '', specialty: '', price_range: '', address: '', spot_type: 'Restaurant' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddContact = async (e) => {
    e.preventDefault();
    try {
      await api.post('/emergency-contacts', { trip_id: activeTripId, ...contactForm });
      showToast('Emergency contact added!');
      setContactForm({ name: '', phone: '', contact_type: 'Coordinator', notes: '' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-sunset-600">
            Admin Console
          </span>
          <h2 className="text-2xl font-bold text-charcoal">Coordinator Dashboard</h2>
        </div>
        <div className="flex gap-2">
          <Link
            to="/attendance"
            className="px-4 py-2 rounded-xl bg-forest-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-soft"
          >
            <CheckSquare className="w-4 h-4" /> Manage Attendance
          </Link>
        </div>
      </div>

      {/* Tabs */}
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

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              { label: 'Total Trips', val: stats?.total_trips ?? 0, color: 'text-forest-700 bg-forest-50' },
              { label: 'Registered Students', val: stats?.total_students ?? 0, color: 'text-sky-700 bg-sky-50' },
              { label: 'Destinations', val: stats?.total_destinations ?? 0, color: 'text-sunset-600 bg-sunset-50' },
              { label: 'Attendance Logs', val: stats?.total_attendance_records ?? 0, color: 'text-emerald-700 bg-emerald-50' },
            ].map((c) => (
              <div key={c.label} className="bg-white rounded-3xl p-5 border border-forest-100 shadow-soft">
                <p className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${c.color}`}>
                  {c.label}
                </p>
                <p className="text-3xl font-bold text-charcoal mt-3">{c.val}</p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-3xl p-5 border border-forest-100 shadow-soft">
            <h3 className="font-bold text-base text-forest-800 mb-3">Quick Coordinator Actions</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-semibold">
              <button onClick={() => setTab('trips')} className="p-4 rounded-2xl bg-cream hover:bg-forest-50 text-left transition">
                + Create a new IV Trip
              </button>
              <button onClick={() => setTab('students')} className="p-4 rounded-2xl bg-cream hover:bg-forest-50 text-left transition">
                + Add / Import Students CSV
              </button>
              <Link to="/announcements" className="p-4 rounded-2xl bg-cream hover:bg-forest-50 text-left transition">
                + Post Trip Announcement
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* TRIPS */}
      {tab === 'trips' && (
        <div className="space-y-5">
          <form onSubmit={handleCreateTrip} className="bg-white rounded-3xl p-5 border border-forest-100 shadow-soft space-y-3">
            <h3 className="font-bold text-sm text-forest-800 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-sunset-500" /> Create New Trip
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input required placeholder="Trip Name" value={tripForm.trip_name} onChange={(e) => setTripForm({ ...tripForm, trip_name: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
              <input required placeholder="College Name" value={tripForm.college_name} onChange={(e) => setTripForm({ ...tripForm, college_name: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
              <input required placeholder="Department" value={tripForm.department} onChange={(e) => setTripForm({ ...tripForm, department: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
              <input required type="date" value={tripForm.start_date} onChange={(e) => setTripForm({ ...tripForm, start_date: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
              <input required type="date" value={tripForm.end_date} onChange={(e) => setTripForm({ ...tripForm, end_date: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
              <input required placeholder="Joining Code (e.g., IV2027ME)" value={tripForm.joining_code} onChange={(e) => setTripForm({ ...tripForm, joining_code: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm uppercase" />
              <input placeholder="Hotel Name (optional)" value={tripForm.hotel_name} onChange={(e) => setTripForm({ ...tripForm, hotel_name: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
              <input placeholder="Hotel Address (optional)" value={tripForm.hotel_address} onChange={(e) => setTripForm({ ...tripForm, hotel_address: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm sm:col-span-2" />
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-forest-700 text-white text-xs font-bold">
              Create Trip
            </button>
          </form>

          <div className="space-y-3">
            {trips.map((t) => (
              <div key={t.id} className="bg-white rounded-2xl p-4 border border-forest-100 shadow-soft flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-charcoal">{t.trip_name}</h4>
                    <span className="px-2 py-0.5 rounded bg-sunset-50 text-sunset-600 text-[10px] font-bold">
                      {t.joining_code}
                    </span>
                  </div>
                  <p className="text-xs text-charcoal/60">
                    {t.college_name} · {t.start_date} to {t.end_date} · {t.participant_count} students
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={t.status}
                    onChange={(e) => handleUpdateTripStatus(t.id, e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-forest-200 text-xs font-semibold"
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="ongoing">Ongoing</option>
                    <option value="completed">Completed</option>
                  </select>
                  <button
                    onClick={() => setActiveTripId(t.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                      t.id === activeTripId ? 'bg-forest-700 text-white' : 'bg-forest-50 text-forest-700'
                    }`}
                  >
                    {t.id === activeTripId ? 'Active' : 'Select'}
                  </button>
                  <button onClick={() => handleDeleteTrip(t.id)} className="p-1.5 text-red-400 hover:text-red-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STUDENTS */}
      {tab === 'students' && (
        <div className="space-y-5">
          <div className="bg-white rounded-3xl p-5 border border-forest-100 shadow-soft space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-sm text-forest-800">Add Student to Active Trip</h3>
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sunset-50 text-sunset-600 border border-sunset-200 text-xs font-bold hover:bg-sunset-100 transition">
                <Upload className="w-3.5 h-3.5" /> Import CSV
                <input type="file" accept=".csv" onChange={handleCsvImport} className="hidden" />
              </label>
            </div>
            <p className="text-[11px] text-charcoal/55">
              CSV columns supported: <code>name, register_number, department, class_year, phone</code>
            </p>
            <form onSubmit={handleAddStudent} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input required placeholder="Full Name" value={stuForm.name} onChange={(e) => setStuForm({ ...stuForm, name: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
              <input required placeholder="Register Number" value={stuForm.register_number} onChange={(e) => setStuForm({ ...stuForm, register_number: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm uppercase" />
              <input placeholder="Phone (optional)" value={stuForm.phone} onChange={(e) => setStuForm({ ...stuForm, phone: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
              <input placeholder="Department" value={stuForm.department} onChange={(e) => setStuForm({ ...stuForm, department: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
              <select value={stuForm.bus_id} onChange={(e) => setStuForm({ ...stuForm, bus_id: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm">
                <option value="">No Bus Assigned</option>
                {buses.map((b) => (
                  <option key={b.id} value={b.id}>{b.bus_name}</option>
                ))}
              </select>
              <button type="submit" className="px-4 py-2 rounded-xl bg-forest-700 text-white text-xs font-bold">
                Add Student
              </button>
            </form>
          </div>

          <div className="bg-white rounded-3xl border border-forest-100 shadow-soft divide-y divide-forest-50">
            {participants.map((p) => (
              <div key={p.id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-charcoal">{p.name}</p>
                  <p className="text-xs text-charcoal/60">
                    {p.register_number} · {p.department} {p.bus_name ? `· ${p.bus_name}` : ''}
                  </p>
                </div>
                <button onClick={() => handleRemoveStudent(p.id)} className="text-red-400 hover:text-red-600 p-1.5">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ITINERARY */}
      {tab === 'itinerary' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={handleAddDay} className="bg-white rounded-3xl p-5 border border-forest-100 shadow-soft space-y-3">
            <h3 className="font-bold text-sm text-forest-800">Add Itinerary Day</h3>
            <div className="grid grid-cols-2 gap-3">
              <input required type="number" min="1" placeholder="Day #" value={dayForm.day_number} onChange={(e) => setDayForm({ ...dayForm, day_number: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
              <input required type="date" value={dayForm.date} onChange={(e) => setDayForm({ ...dayForm, date: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
            </div>
            <input required placeholder="Day Title (e.g., Sightseeing & Return)" value={dayForm.title} onChange={(e) => setDayForm({ ...dayForm, title: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
            <input placeholder="Starting Location" value={dayForm.starting_location} onChange={(e) => setDayForm({ ...dayForm, starting_location: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
            <input placeholder="Accommodation" value={dayForm.accommodation} onChange={(e) => setDayForm({ ...dayForm, accommodation: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
            <button type="submit" className="px-5 py-2 rounded-xl bg-forest-700 text-white text-xs font-bold">Add Day</button>
          </form>

          <form onSubmit={handleAddActivity} className="bg-white rounded-3xl p-5 border border-forest-100 shadow-soft space-y-3">
            <h3 className="font-bold text-sm text-forest-800">Add Activity</h3>
            <select required value={actForm.itinerary_day_id} onChange={(e) => setActForm({ ...actForm, itinerary_day_id: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-forest-200 text-sm">
              <option value="">Select Day</option>
              {days.map((d) => (
                <option key={d.id} value={d.id}>Day {d.day_number}: {d.title}</option>
              ))}
            </select>
            <input required placeholder="Activity Title" value={actForm.title} onChange={(e) => setActForm({ ...actForm, title: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input required placeholder="Start (09:00 AM)" value={actForm.start_time} onChange={(e) => setActForm({ ...actForm, start_time: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
              <input placeholder="End (10:30 AM)" value={actForm.end_time} onChange={(e) => setActForm({ ...actForm, end_time: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input placeholder="Location" value={actForm.location} onChange={(e) => setActForm({ ...actForm, location: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
              <select value={actForm.activity_type} onChange={(e) => setActForm({ ...actForm, activity_type: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm">
                <option value="visit">IV Visit</option>
                <option value="travel">Travel</option>
                <option value="meal">Meal</option>
                <option value="sightseeing">Sightseeing</option>
                <option value="hotel">Hotel</option>
              </select>
            </div>
            <button type="submit" className="px-5 py-2 rounded-xl bg-sunset-500 text-white text-xs font-bold">Add Activity</button>
          </form>
        </div>
      )}

      {/* DESTINATIONS */}
      {tab === 'destinations' && (
        <div className="space-y-5">
          <form onSubmit={handleCreateDest} className="bg-white rounded-3xl p-5 border border-forest-100 shadow-soft space-y-3">
            <h3 className="font-bold text-sm text-forest-800">Add Destination to Trip</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input required placeholder="Destination Name" value={destForm.name} onChange={(e) => setDestForm({ ...destForm, name: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
              <input required placeholder="City" value={destForm.city} onChange={(e) => setDestForm({ ...destForm, city: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
              <input required placeholder="State" value={destForm.state} onChange={(e) => setDestForm({ ...destForm, state: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
              <select value={destForm.category} onChange={(e) => setDestForm({ ...destForm, category: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm">
                <option>Industrial Visit</option>
                <option>Historical Monument</option>
                <option>Nature & Heritage</option>
                <option>Tourist Spot</option>
              </select>
              <input placeholder="Latitude (e.g. 12.9716)" value={destForm.latitude} onChange={(e) => setDestForm({ ...destForm, latitude: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
              <input placeholder="Longitude (e.g. 77.5946)" value={destForm.longitude} onChange={(e) => setDestForm({ ...destForm, longitude: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
              <input placeholder="Image URL (optional)" value={destForm.main_image} onChange={(e) => setDestForm({ ...destForm, main_image: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm sm:col-span-2" />
              <input type="number" min="1" placeholder="Day #" value={destForm.day_number} onChange={(e) => setDestForm({ ...destForm, day_number: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
            </div>
            <input placeholder="Short description" value={destForm.short_description} onChange={(e) => setDestForm({ ...destForm, short_description: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
            <textarea rows={2} placeholder="Verified historical background..." value={destForm.history} onChange={(e) => setDestForm({ ...destForm, history: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
            <button type="submit" className="px-5 py-2 rounded-xl bg-forest-700 text-white text-xs font-bold">Add Destination</button>
          </form>

          {/* Add Attraction & Food Spot to Existing Destination */}
          {destinations.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <form onSubmit={handleAddAttraction} className="bg-white rounded-3xl p-5 border border-forest-100 shadow-soft space-y-2.5">
                <h4 className="font-bold text-sm text-forest-800 flex items-center gap-1.5">
                  <Landmark className="w-4 h-4 text-sunset-500" /> Add Famous Attraction
                </h4>
                <select value={extraTargetDest} onChange={(e) => setExtraTargetDest(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-forest-200 text-xs">
                  {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
                <input required placeholder="Attraction name" value={attrForm.name} onChange={(e) => setAttrForm({ ...attrForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-forest-200 text-xs" />
                <input placeholder="Location" value={attrForm.location} onChange={(e) => setAttrForm({ ...attrForm, location: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-forest-200 text-xs" />
                <input placeholder="Short description" value={attrForm.description} onChange={(e) => setAttrForm({ ...attrForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-forest-200 text-xs" />
                <button type="submit" className="px-4 py-2 rounded-xl bg-forest-700 text-white text-xs font-bold">Save Attraction</button>
              </form>

              <form onSubmit={handleAddFood} className="bg-white rounded-3xl p-5 border border-forest-100 shadow-soft space-y-2.5">
                <h4 className="font-bold text-sm text-forest-800 flex items-center gap-1.5">
                  <Utensils className="w-4 h-4 text-sunset-500" /> Add Food Spot / Café
                </h4>
                <select value={extraTargetDest} onChange={(e) => setExtraTargetDest(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-forest-200 text-xs">
                  {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
                <input required placeholder="Restaurant / Spot name" value={foodForm.name} onChange={(e) => setFoodForm({ ...foodForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-forest-200 text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <input placeholder="Famous dish" value={foodForm.specialty} onChange={(e) => setFoodForm({ ...foodForm, specialty: e.target.value })} className="px-3 py-2 rounded-xl border border-forest-200 text-xs" />
                  <input placeholder="Price (₹100–₹250)" value={foodForm.price_range} onChange={(e) => setFoodForm({ ...foodForm, price_range: e.target.value })} className="px-3 py-2 rounded-xl border border-forest-200 text-xs" />
                </div>
                <input placeholder="Address" value={foodForm.address} onChange={(e) => setFoodForm({ ...foodForm, address: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-forest-200 text-xs" />
                <button type="submit" className="px-4 py-2 rounded-xl bg-sunset-500 text-white text-xs font-bold">Save Food Spot</button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* EMERGENCY */}
      {tab === 'emergency' && (
        <div className="space-y-4">
          <form onSubmit={handleAddContact} className="bg-white rounded-3xl p-5 border border-forest-100 shadow-soft grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input required placeholder="Name (e.g., Faculty In-Charge)" value={contactForm.name} onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
            <input required placeholder="Phone Number" value={contactForm.phone} onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
            <select value={contactForm.contact_type} onChange={(e) => setContactForm({ ...contactForm, contact_type: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm">
              <option>Coordinator</option>
              <option>Faculty</option>
              <option>Driver</option>
              <option>Hospital</option>
              <option>Emergency</option>
            </select>
            <input placeholder="Notes" value={contactForm.notes} onChange={(e) => setContactForm({ ...contactForm, notes: e.target.value })} className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm" />
            <button type="submit" className="sm:col-span-2 px-5 py-2.5 rounded-xl bg-forest-700 text-white text-xs font-bold">Add Emergency Contact</button>
          </form>

          <div className="bg-white rounded-3xl border border-forest-100 divide-y divide-forest-50">
            {contacts.map((c) => (
              <div key={c.id} className="px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold">{c.name} <span className="text-xs text-forest-700">({c.contact_type})</span></p>
                  <p className="text-xs text-charcoal/60">{c.phone}</p>
                </div>
                <button
                  onClick={async () => {
                    await api.delete(`/emergency-contacts/${c.id}`);
                    loadAll();
                  }}
                  className="text-red-400 hover:text-red-600 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
