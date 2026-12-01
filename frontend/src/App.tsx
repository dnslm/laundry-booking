import { Navigate, Route, Routes } from 'react-router-dom';
import { RequireAdmin } from './auth/RequireAdmin';
import { RequireAuth } from './auth/RequireAuth';
import { useAuth } from './auth/AuthContext';
import Layout from './components/Layout/Layout';
import BookingPage from './pages/BookingPage/BookingPage';
import { LoginPage } from './pages/LoginPage/LoginPage';
import MyBookingsPage from './pages/MyBookingsPage/MyBookingsPage';
import NotFound from './pages/NotFound/NotFound';
import { RegisterPage } from './pages/RegisterPage/RegisterPage';

function HomeRedirect() {
  const { user, status } = useAuth();

  if (status === 'loading') {
    return <p className="page-stub">Загрузка…</p>;
  }

  return <Navigate to={user ? '/booking' : '/login'} replace />;
}

// Temporary stub for pages that are being integrated from the booking and admin PRs.
function UnderConstruction() {
  return (
    <main className="page-stub">
      <h1>Раздел в разработке</h1>
      <p>Эта страница появится на следующем этапе.</p>
    </main>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/" element={<HomeRedirect />} />

      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route path="/booking" element={<BookingPage />} />
        <Route path="/my" element={<MyBookingsPage />} />
        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <UnderConstruction />
            </RequireAdmin>
          }
        />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
