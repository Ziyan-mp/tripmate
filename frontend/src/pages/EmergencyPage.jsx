import { useEffect, useState } from 'react';
import { PhoneCall, Hotel, ShieldAlert, WifiOff } from 'lucide-react';
import { api, cacheLoad, cacheSave } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';

export default function EmergencyPage() {
  const { activeTripId } = useAuth();
  const [info, setInfo] = useState(null);
  const [offline, setOffline] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeTripId) return;
    api
      .get(`/trips/${activeTripId}/emergency-contacts`)
      .then((data) => {
        setInfo(data);
        cacheSave(`emergency_${activeTripId}`, data);
        setOffline(false);
      })
      .catch(() => {
        setInfo(cacheLoad(`emergency_${activeTripId}`, { contacts: [] }));
        setOffline(true);
      })
      .finally(() => setLoading(false));
  }, [activeTripId]);

  if (loading) return <LoadingSpinner label="Loading emergency info..." />;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold text-charcoal">Emergency Information</h2>
          <p className="text-sm text-charcoal/65">One-tap contacts & hotel details saved for offline use</p>
        </div>
        {offline && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
            <WifiOff className="w-3.5 h-3.5" /> Offline Mode
          </span>
        )}
      </div>

      {/* Hotel Info */}
      {info?.hotel_name && (
        <div className="bg-forest-700 text-white rounded-3xl p-5 shadow-soft flex items-start gap-4">
          <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
            <Hotel className="w-5 h-5 text-sunset-300" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-white/70 font-bold">Trip Hotel / Stay</p>
            <h3 className="text-lg font-bold">{info.hotel_name}</h3>
            {info.hotel_address && <p className="text-xs text-white/80 mt-1">{info.hotel_address}</p>}
          </div>
        </div>
      )}

      {/* Contacts List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {(info?.contacts || []).map((c) => (
          <div
            key={c.id}
            className="bg-white rounded-2xl p-4 border border-forest-100 shadow-soft flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <span
                className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase mb-1 ${
                  c.contact_type === 'Emergency' || c.contact_type === 'Hospital'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-forest-50 text-forest-700'
                }`}
              >
                {c.contact_type}
              </span>
              <p className="font-bold text-sm text-charcoal truncate">{c.name}</p>
              <p className="text-xs font-semibold text-forest-700 mt-0.5">{c.phone}</p>
              {c.notes && <p className="text-[11px] text-charcoal/55 mt-0.5">{c.notes}</p>}
            </div>
            <a
              href={`tel:${c.phone}`}
              className="w-11 h-11 rounded-2xl bg-sunset-500 hover:bg-sunset-600 text-white flex items-center justify-center shrink-0 shadow transition"
              aria-label={`Call ${c.name}`}
            >
              <PhoneCall className="w-5 h-5" />
            </a>
          </div>
        ))}
      </div>

      {/* Safety Instructions */}
      <div className="bg-amber-50 border border-amber-200 rounded-3xl p-5 space-y-2">
        <h3 className="font-bold text-sm text-amber-900 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4" /> Important Safety Instructions
        </h3>
        <ul className="text-xs sm:text-sm text-amber-900/85 space-y-1.5 list-disc pl-5">
          <li>Always stay with your group and inform the coordinator before leaving the designated area.</li>
          <li>Carry your College ID card and keep your phone charged throughout the day.</li>
          <li>If separated from the bus, stay at the destination entrance and call your coordinator immediately.</li>
          <li>Dial <strong>112</strong> (National Emergency Number in India) for urgent medical, police, or fire help.</li>
        </ul>
      </div>
    </div>
  );
}
