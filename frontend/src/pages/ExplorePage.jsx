import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass, Search, MapPin, Heart, Map, Landmark, Utensils } from 'lucide-react';
import { api, cacheLoad, cacheSave, resolveImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const CATEGORIES = ['All', 'Industrial Visit', 'Historical Monument', 'Nature & Heritage', 'Tourist Spot'];

export default function ExplorePage() {
  const { activeTripId } = useAuth();
  const { showToast } = useToast();
  const [destinations, setDestinations] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);

  const loadDestinations = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (activeTripId) params.set('trip_id', activeTripId);
      const data = await api.get(`/destinations?${params.toString()}`);
      setDestinations(data);
      cacheSave(`destinations_${activeTripId}`, data);
    } catch {
      const cached = cacheLoad(`destinations_${activeTripId}`, []);
      setDestinations(cached);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDestinations();
  }, [activeTripId]);

  const toggleFav = async (e, dest) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      if (dest.is_favourite) {
        await api.delete(`/favourites/${dest.id}`);
        showToast('Removed from favourites');
      } else {
        await api.post('/favourites', { destination_id: dest.id });
        showToast('Saved to favourites!');
      }
      setDestinations((prev) =>
        prev.map((d) => (d.id === dest.id ? { ...d, is_favourite: !d.is_favourite } : d))
      );
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const filtered = destinations.filter((d) => {
    const matchCat = category === 'All' || d.category.toLowerCase() === category.toLowerCase();
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      d.name.toLowerCase().includes(q) ||
      d.city.toLowerCase().includes(q) ||
      (d.short_description || '').toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  if (loading) return <LoadingSpinner label="Exploring destinations..." />;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-charcoal">Explore Destinations</h2>
          <p className="text-sm text-charcoal/65">
            History, famous attractions, local food spots & visitor tips
          </p>
        </div>
        <Link
          to="/map"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-forest-700 hover:bg-forest-800 text-white text-xs font-semibold shadow-soft transition"
        >
          <Map className="w-4 h-4" /> View Route Map
        </Link>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-charcoal/45 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search destinations, cities, monuments..."
          className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-forest-100 text-sm shadow-soft focus:outline-none focus:ring-2 focus:ring-forest-600"
        />
      </div>

      {/* Category Chips */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition border ${
              category === cat
                ? 'bg-forest-700 text-white border-forest-700'
                : 'bg-white text-charcoal/75 border-forest-100 hover:border-forest-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No destinations found"
          description="Try clearing your search or selecting a different category."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-5">
          {filtered.map((dest) => (
            <Link
              key={dest.id}
              to={`/explore/${dest.id}`}
              className="group bg-white rounded-3xl overflow-hidden border border-forest-100 shadow-soft hover:shadow-card hover:-translate-y-0.5 transition flex flex-col"
            >
              <div className="relative h-52 bg-forest-100 overflow-hidden">
                {dest.main_image ? (
                  <img
                    src={resolveImageUrl(dest.main_image)}
                    alt={dest.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-forest-300">
                    <Compass className="w-12 h-12" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                <div className="absolute top-3 left-3 flex gap-1.5">
                  {dest.visit_order && (
                    <span className="px-2.5 py-1 rounded-full bg-forest-800/90 text-white text-[11px] font-bold">
                      Stop #{dest.visit_order}
                    </span>
                  )}
                  <span className="px-2.5 py-1 rounded-full bg-white/90 text-forest-800 text-[11px] font-semibold">
                    {dest.category}
                  </span>
                </div>
                <button
                  onClick={(e) => toggleFav(e, dest)}
                  className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow transition"
                  aria-label="Save to favourites"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      dest.is_favourite ? 'fill-rose-500 text-rose-500' : 'text-charcoal/70'
                    }`}
                  />
                </button>
                <div className="absolute bottom-3 left-3 text-white flex items-center gap-1 text-xs font-medium">
                  <MapPin className="w-3.5 h-3.5 text-sunset-300" />
                  {dest.city}, {dest.state}
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <h3 className="text-lg font-bold text-charcoal group-hover:text-forest-700 transition leading-snug">
                  {dest.name}
                </h3>
                <p className="text-xs sm:text-sm text-charcoal/70 line-clamp-2 mt-1.5 flex-1">
                  {dest.short_description}
                </p>
                <div className="flex items-center gap-4 mt-4 pt-3 border-t border-forest-50 text-xs font-semibold text-forest-700">
                  <span className="flex items-center gap-1">
                    <Landmark className="w-3.5 h-3.5 text-sunset-500" />
                    {dest.attraction_count || 0} Attractions
                  </span>
                  <span className="flex items-center gap-1">
                    <Utensils className="w-3.5 h-3.5 text-sunset-500" />
                    {dest.food_spot_count || 0} Food Spots
                  </span>
                  <span className="ml-auto text-forest-700">Read guide →</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
