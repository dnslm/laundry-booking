import { NavLink } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import styles from './Navigation.module.css';

function Navigation() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive ? `${styles.link} ${styles.active}` : styles.link;

  return (
    <nav className={styles.navigation} aria-label="Основная навигация">
      <NavLink to="/booking" className={linkClass}>
        Бронирование
      </NavLink>

      {!isAdmin && (
        <NavLink to="/my" className={linkClass}>
          Мои брони
        </NavLink>
      )}

      {isAdmin && (
        <NavLink to="/admin" className={linkClass}>
          Администрирование
        </NavLink>
      )}
    </nav>
  );
}

export default Navigation;
