import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AppLayout from './layouts/AppLayout';
import LoadingSpinner from './components/LoadingSpinner';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import HomePage from './pages/HomePage';
import ItineraryPage from './pages/ItineraryPage';
import AttendancePage from './pages/AttendancePage';
import ExplorePage from './pages/ExplorePage';
import DestinationDetailPage from './pages/DestinationDetailPage';
import MapPage from './pages/MapPage';
import ParticipantsPage from './pages/ParticipantsPage';
import AnnouncementsPage from './pages/AnnouncementsPage';
import MemoriesPage from './pages/MemoriesPage';
import EmergencyPage from './pages/EmergencyPage';
import ExpensesPackingPage from './pages/ExpensesPackingPage';
import ProfilePage from './pages/ProfilePage';
import CoordinatorPage from './pages/CoordinatorPage';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-cream"><LoadingSpinner label="Starting TripMate..." /></div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<HomePage />} />
        <Route path="itinerary" element={<ItineraryPage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="explore" element={<ExplorePage />} />
        <Route path="explore/:id" element={<DestinationDetailPage />} />
        <Route path="map" element={<MapPage />} />
        <Route path="participants" element={<ParticipantsPage />} />
        <Route path="announcements" element={<AnnouncementsPage />} />
        <Route path="memories" element={<MemoriesPage />} />
        <Route path="expenses" element={<ExpensesPackingPage />} />
        <Route path="emergency" element={<EmergencyPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="coordinator" element={<CoordinatorPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
