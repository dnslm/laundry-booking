import { NavLink } from 'react-router-dom';
import styles from './Navigation.module.css';

function Navigation() {
  return (
    <nav className={styles.navigation}>
      <NavLink
        to="/booking"
        className={({ isActive }) => (isActive ? `${styles.link} ${styles.active}` : styles.link)}
      >
        Бронирование
      </NavLink>

      <NavLink
        to="/my"
        className={({ isActive }) => (isActive ? `${styles.link} ${styles.active}` : styles.link)}
      >
        Мои бронирования
      </NavLink>

      <NavLink
        to="/admin"
        className={({ isActive }) => (isActive ? `${styles.link} ${styles.active}` : styles.link)}
      >
        Администрирование
      </NavLink>
    </nav>
  );
}

export default Navigation;
