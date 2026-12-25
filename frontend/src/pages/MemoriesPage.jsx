import { useEffect, useState } from 'react';
import { Camera, Upload, Trash2, MapPin, Plus, X } from 'lucide-react';
import { api, resolveImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function MemoriesPage() {
  const { activeTripId, user, isCoordinator } = useAuth();
  const { showToast } = useToast();
  const [memories, setMemories] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [filterDest, setFilterDest] = useState('all');
  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);

  const [file, setFile] = useState(null);
  const [caption, setCaption] = useState('');
  const [destId, setDestId] = useState('');
  const [dayNum, setDayNum] = useState('1');
  const [uploading, setUploading] = useState(false);

  const load = () => {
    if (!activeTripId) return;
    setLoading(true);
    Promise.all([
      api.get(`/trips/${activeTripId}/memories`),
      api.get(`/destinations?trip_id=${activeTripId}`),
    ])
      .then(([m, d]) => {
        setMemories(m);
        setDestinations(d);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [activeTripId]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      showToast('Please select a photo to upload.', 'error');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('trip_id', String(activeTripId));
      fd.append('caption', caption);
      if (destId) fd.append('destination_id', String(destId));
      if (dayNum) fd.append('day_number', String(dayNum));
      fd.append('file', file);

      await api.post('/memories/upload', fd);
      showToast('Memory uploaded! 📸');
      setShowUpload(false);
      setFile(null);
      setCaption('');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (m) => {
    if (!window.confirm('Delete this photo memory?')) return;
    try {
      await api.delete(`/memories/${m.id}`);
      showToast('Memory removed');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const filtered = memories.filter(
    (m) => filterDest === 'all' || String(m.destination_id) === filterDest
  );

  if (loading) return <LoadingSpinner label="Loading trip memories..." />;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-charcoal">Trip Memories</h2>
          <p className="text-sm text-charcoal/65">Share group photos & favorite moments from the IV</p>
        </div>
        <button
          onClick={() => setShowUpload(!showUpload)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-forest-700 hover:bg-forest-800 text-white text-xs font-bold shadow-soft transition"
        >
          {showUpload ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showUpload ? 'Close' : 'Upload Photo'}
        </button>
      </div>

      {/* Upload Form */}
      {showUpload && (
        <form
          onSubmit={handleUpload}
          className="bg-white rounded-3xl p-5 border-2 border-forest-200 shadow-card space-y-3"
        >
          <h3 className="font-bold text-sm text-forest-800 flex items-center gap-1.5">
            <Upload className="w-4 h-4 text-sunset-500" /> Add a Trip Memory
          </h3>
          <input
            type="file"
            accept="image/*"
            required
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="w-full text-xs file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-forest-50 file:text-forest-700 file:font-semibold hover:file:bg-forest-100"
          />
          <input
            type="text"
            placeholder="Write a short caption..."
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-forest-200 text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={destId}
              onChange={(e) => setDestId(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-forest-200 text-sm"
            >
              <option value="">Any Destination (Optional)</option>
              {destinations.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <select
              value={dayNum}
              onChange={(e) => setDayNum(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-forest-200 text-sm"
            >
              <option value="1">Day 1</option>
              <option value="2">Day 2</option>
              <option value="3">Day 3</option>
              <option value="4">Day 4</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={uploading}
            className="px-5 py-2.5 rounded-xl bg-forest-700 text-white text-xs font-bold hover:bg-forest-800 disabled:opacity-60"
          >
            {uploading ? 'Uploading...' : 'Post Memory'}
          </button>
        </form>
      )}

      {/* Filter Chips */}
      {destinations.length > 0 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setFilterDest('all')}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
              filterDest === 'all' ? 'bg-forest-700 text-white border-forest-700' : 'bg-white border-forest-100 text-charcoal/75'
            }`}
          >
            All Photos ({memories.length})
          </button>
          {destinations.map((d) => (
            <button
              key={d.id}
              onClick={() => setFilterDest(String(d.id))}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                filterDest === String(d.id)
                  ? 'bg-forest-700 text-white border-forest-700'
                  : 'bg-white border-forest-100 text-charcoal/75'
              }`}
            >
              {d.name.split('(')[0].trim()}
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={Camera}
          title="No memories yet"
          description="Upload the first group photo from your Industrial Visit!"
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((m) => (
            <div
              key={m.id}
              className="bg-white rounded-3xl overflow-hidden border border-forest-100 shadow-soft flex flex-col"
            >
              <div className="relative aspect-[4/3] bg-forest-50 overflow-hidden">
                <img
                  src={resolveImageUrl(m.image_url)}
                  alt={m.caption || 'Trip memory'}
                  className="w-full h-full object-cover"
                />
                {(isCoordinator || m.user_id === user?.id) && (
                  <button
                    onClick={() => handleDelete(m)}
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 text-red-500 hover:bg-red-50 flex items-center justify-center shadow"
                    title="Delete photo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <p className="text-sm text-charcoal font-medium leading-snug">
                  {m.caption || 'Trip memory'}
                </p>
                <div className="mt-auto pt-3 flex items-center justify-between text-[11px] text-charcoal/60">
                  <span className="font-semibold text-forest-700">{m.user_name}</span>
                  {m.destination_name && (
                    <span className="inline-flex items-center gap-1 truncate max-w-[140px]">
                      <MapPin className="w-3 h-3 text-sunset-500" />
                      {m.destination_name.split('(')[0].trim()}
                    </span>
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
