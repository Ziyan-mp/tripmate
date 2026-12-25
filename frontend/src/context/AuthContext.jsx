import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getAuthToken, setAuthToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [trips, setTrips] = useState([]);
  const [activeTripId, setActiveTripIdState] = useState(() => {
    const saved = localStorage.getItem('tripmate_active_trip');
    return saved ? Number(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  const setActiveTripId = useCallback((id) => {
    setActiveTripIdState(id);
    if (id) localStorage.setItem('tripmate_active_trip', String(id));
    else localStorage.removeItem('tripmate_active_trip');
  }, []);

  const refreshMe = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api.get('/auth/me');
      setUser(data.user);
      setTrips(data.trips || []);
      setActiveTripIdState((prev) => {
        if (prev && (data.trips || []).some((t) => t.id === prev)) return prev;
        const nextId = data.active_trip_id || (data.trips?.[0]?.id ?? null);
        if (nextId) localStorage.setItem('tripmate_active_trip', String(nextId));
        return nextId;
      });
    } catch {
      setAuthToken(null);
      setUser(null);
      setTrips([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (payload) => {
    const data = await api.post('/auth/login', payload);
    setAuthToken(data.token);
    setUser(data.user);
    setTrips(data.trips || []);
    setActiveTripId(data.active_trip_id || (data.trips?.[0]?.id ?? null));
    return data;
  };

  const register = async (payload) => {
    const data = await api.post('/auth/register', payload);
    setAuthToken(data.token);
    setUser(data.user);
    setTrips(data.trips || []);
    setActiveTripId(data.active_trip_id || (data.trips?.[0]?.id ?? null));
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout', {});
    } catch {}
    setAuthToken(null);
    setUser(null);
    setTrips([]);
    setActiveTripId(null);
  };

  const activeTrip = trips.find((t) => t.id === activeTripId) || trips[0] || null;

  return (
    <AuthContext.Provider
      value={{
        user,
        trips,
        activeTrip,
        activeTripId: activeTrip?.id ?? activeTripId,
        setActiveTripId,
        loading,
        login,
        register,
        logout,
        refreshMe,
        isCoordinator: user?.role === 'coordinator',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
