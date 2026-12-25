import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import { Map as MapIcon, List, LocateFixed, Navigation, MapPin } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';

export default function MapPage() {
  const { activeTripId } = useAuth();
  const { showToast } = useToast();
  const [destinations, setDestinations] = useState([]);
  const [view, setView] = useState('map'); // 'map' | 'list'
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const userMarkerRef = useRef(null);

  useEffect(() => {
    if (!activeTripId) return;
    api
      .get(`/destinations?trip_id=${activeTripId}`)
      .then((data) => setDestinations(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [activeTripId]);

  useEffect(() => {
    if (view !== 'map' || loading || !mapContainerRef.current) return;

    const coords = destinations.filter((d) => d.latitude && d.longitude);
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const center = coords.length ? [coords[0].latitude, coords[0].longitude] : [12.9716, 77.5946];
    const map = L.map(mapContainerRef.current, { zoomControl: true }).setView(center, 8);
    mapRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    if (coords.length > 0) {
      const latLngs = coords.map((d) => [d.latitude, d.longitude]);

      // Dashed travel route connecting destinations in visit order
      L.polyline(latLngs, {
        color: '#E89A55',
        weight: 4,
        opacity: 0.9,
        dashArray: '8, 8',
      }).addTo(map);

      coords.forEach((d, idx) => {
        const icon = L.divIcon({
          className: 'custom-pin',
          html: `<div style="width:34px;height:34px;border-radius:9999px;background:#174C3C;color:#fff;border:3px solid #E89A55;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;box-shadow:0 4px 12px rgba(0,0,0,0.3);">${
            d.visit_order || idx + 1
          }</div>`,
          iconSize: [34, 34],
          iconAnchor: [17, 17],
        });

        const popupHtml = `
          <div style="min-width:190px;font-family:Inter,sans-serif;">
            <p style="margin:0;font-size:11px;color:#E89A55;font-weight:700;">Stop #${d.visit_order || idx + 1} · Day ${d.day_number || 1}</p>
            <h4 style="margin:2px 0;font-size:14px;font-weight:700;color:#174C3C;">${d.name}</h4>
            <p style="margin:0 0 8px;font-size:12px;color:#555;">${d.city}, ${d.state}</p>
            <a href="/explore/${d.id}" style="color:#174C3C;font-weight:600;font-size:12px;text-decoration:underline;margin-right:10px;">Details</a>
            <a href="https://www.google.com/maps/search/?api=1&query=${d.latitude},${d.longitude}" target="_blank" rel="noopener noreferrer" style="color:#E89A55;font-weight:600;font-size:12px;text-decoration:underline;">Navigate ↗</a>
          </div>
        `;
        L.marker([d.latitude, d.longitude], { icon }).addTo(map).bindPopup(popupHtml);
      });

      map.fitBounds(latLngs, { padding: [45, 45] });
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [destinations, view, loading]);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported on this device.', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        if (mapRef.current) {
          if (userMarkerRef.current) {
            userMarkerRef.current.setLatLng([latitude, longitude]);
          } else {
            userMarkerRef.current = L.circleMarker([latitude, longitude], {
              radius: 9,
              fillColor: '#2563EB',
              color: '#fff',
              weight: 3,
              fillOpacity: 1,
            })
              .addTo(mapRef.current)
              .bindPopup('You are here');
          }
          mapRef.current.setView([latitude, longitude], 13);
        }
        showToast('Showing your current location');
        setLocating(false);
      },
      () => {
        showToast('Location permission denied or unavailable.', 'info');
        setLocating(false);
      }
    );
  };

  if (loading) return <LoadingSpinner label="Loading route map..." />;

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-charcoal">Trip Route Map</h2>
          <p className="text-sm text-charcoal/65">
            {destinations.length} destinations connected in travel order
          </p>
        </div>
        <div className="flex items-center gap-2">
          {view === 'map' && (
            <button
              onClick={handleLocateMe}
              disabled={locating}
              className="px-3.5 py-2 rounded-xl bg-white border border-forest-200 text-forest-700 text-xs font-semibold flex items-center gap-1.5 shadow-soft hover:bg-forest-50 transition"
            >
              <LocateFixed className="w-4 h-4" /> {locating ? 'Locating...' : 'My Location'}
            </button>
          )}
          <div className="flex bg-white p-1 rounded-xl border border-forest-100 shadow-soft">
            <button
              onClick={() => setView('map')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                view === 'map' ? 'bg-forest-700 text-white' : 'text-charcoal/70'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" /> Map
            </button>
            <button
              onClick={() => setView('list')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                view === 'list' ? 'bg-forest-700 text-white' : 'text-charcoal/70'
              }`}
            >
              <List className="w-3.5 h-3.5" /> List
            </button>
          </div>
        </div>
      </div>

      {view === 'map' ? (
        <div className="bg-white p-2 rounded-3xl border border-forest-100 shadow-card">
          <div ref={mapContainerRef} className="w-full h-[62vh] min-h-[380px] rounded-2xl" />
        </div>
      ) : (
        <div className="space-y-3">
          {destinations.map((d, i) => (
            <div
              key={d.id}
              className="bg-white rounded-2xl p-4 border border-forest-100 shadow-soft flex items-center gap-4"
            >
              <div className="w-10 h-10 rounded-full bg-forest-700 border-2 border-sunset-500 text-white font-bold text-sm flex items-center justify-center shrink-0">
                {d.visit_order || i + 1}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-bold text-sunset-600 uppercase">Day {d.day_number}</p>
                <Link to={`/explore/${d.id}`} className="font-bold text-charcoal hover:text-forest-700">
                  {d.name}
                </Link>
                <p className="text-xs text-charcoal/65 flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> {d.city}, {d.state}
                </p>
              </div>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${d.latitude},${d.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-forest-50 text-forest-700 text-xs font-bold flex items-center gap-1.5 shrink-0"
              >
                <Navigation className="w-3.5 h-3.5" /> Open
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
