import { useEffect, useState } from 'react';
import { Megaphone, Plus, Trash2, Clock, CheckCheck } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const PRIORITY_STYLE = {
  urgent: 'bg-red-100 text-red-700 border-red-200',
  important: 'bg-sunset-100 text-sunset-600 border-sunset-200',
  normal: 'bg-forest-50 text-forest-700 border-forest-100',
};

export default function AnnouncementsPage() {
  const { activeTripId, isCoordinator } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: '',
    message: '',
    priority: 'normal',
    category: 'General',
  });
  const [lastSeen, setLastSeen] = useState(() => Number(localStorage.getItem('tm_ann_seen') || 0));

  const load = () => {
    if (!activeTripId) return;
    setLoading(true);
    api
      .get(`/trips/${activeTripId}/announcements`)
      .then((data) => setItems(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [activeTripId]);

  const markAllRead = () => {
    const now = Date.now();
    localStorage.setItem('tm_ann_seen', String(now));
    setLastSeen(now);
    showToast('All announcements marked as read');
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/announcements', { trip_id: activeTripId, ...form });
      showToast('Announcement posted!');
      setShowForm(false);
      setForm({ title: '', message: '', priority: 'normal', category: 'General' });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this announcement?')) return;
    try {
      await api.delete(`/announcements/${id}`);
      showToast('Announcement removed');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading announcements..." />;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-charcoal">Announcements</h2>
          <p className="text-sm text-charcoal/65">Latest updates, meal times & reminders</p>
        </div>
        <div className="flex gap-2">
          {items.length > 0 && (
            <button
              onClick={markAllRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-forest-200 text-forest-700 text-xs font-semibold hover:bg-forest-50 transition"
            >
              <CheckCheck className="w-4 h-4" /> Mark Read
            </button>
          )}
          {isCoordinator && (
            <button
              onClick={() => setShowForm(!showForm)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-forest-700 text-white text-xs font-semibold hover:bg-forest-800 shadow-soft transition"
            >
              <Plus className="w-4 h-4" /> Post Update
            </button>
          )}
        </div>
      </div>

      {isCoordinator && showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-3xl p-5 border-2 border-forest-200 shadow-card space-y-3"
        >
          <h3 className="font-bold text-sm text-forest-800">New Announcement</h3>
          <input
            required
            placeholder="Title (e.g., Bus Departure Reminder)"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-forest-200 text-sm"
          />
          <textarea
            required
            rows={3}
            placeholder="Write announcement message..."
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-forest-200 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm"
            >
              <option value="normal">Normal Priority</option>
              <option value="important">Important</option>
              <option value="urgent">Urgent</option>
            </select>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-forest-200 text-sm"
            >
              <option>General</option>
              <option>Departure Reminder</option>
              <option>Schedule Change</option>
              <option>Destination Update</option>
              <option>Meal Reminder</option>
              <option>Hotel Info</option>
              <option>Emergency</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl border border-forest-200 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-forest-700 text-white text-xs font-semibold"
            >
              Publish
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No announcements yet"
          description="Important trip updates from your coordinator will appear here."
        />
      ) : (
        <div className="space-y-3.5">
          {items.map((a) => {
            const isUnread = new Date(a.created_at).getTime() > lastSeen;
            return (
              <div
                key={a.id}
                className={`bg-white rounded-3xl p-5 border shadow-soft transition ${
                  a.priority === 'urgent'
                    ? 'border-red-200'
                    : isUnread
                    ? 'border-sunset-300'
                    : 'border-forest-100'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    {isUnread && <span className="w-2.5 h-2.5 rounded-full bg-sunset-500" title="Unread" />}
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold uppercase ${
                        PRIORITY_STYLE[a.priority] || PRIORITY_STYLE.normal
                      }`}
                    >
                      {a.priority}
                    </span>
                    <span className="text-[11px] font-semibold text-charcoal/60">{a.category}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-charcoal/50 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {a.created_at ? new Date(a.created_at).toLocaleString() : ''}
                    </span>
                    {isCoordinator && (
                      <button
                        onClick={() => handleDelete(a.id)}
                        className="text-red-400 hover:text-red-600 p-1"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                <h3 className="text-base font-bold text-charcoal">{a.title}</h3>
                <p className="text-sm text-charcoal/75 mt-1 leading-relaxed">{a.message}</p>
                <p className="text-[11px] text-forest-700 font-medium mt-3">
                  Posted by {a.author_name}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
