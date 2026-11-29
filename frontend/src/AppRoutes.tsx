import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout/Layout';
import NotFound from './pages/NotFound/NotFound';
import PlaceholderPage from './pages/PlaceholderPage/PlaceholderPage';

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Страницы авторизации — без общей шапки */}
        <Route path="/login" element={<PlaceholderPage title="Вход" />} />
        <Route path="/register" element={<PlaceholderPage title="Регистрация" />} />

        {/* Основные страницы — с общей шапкой */}
        <Route element={<Layout />}>
          <Route path="/booking" element={<PlaceholderPage title="Бронирование" />} />
          <Route path="/my" element={<PlaceholderPage title="Мои бронирования" />} />
          <Route path="/admin" element={<PlaceholderPage title="Администрирование" />} />
        </Route>

        {/* Неизвестные адреса */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default AppRoutes;
