import { Link, useNavigate } from 'react-router-dom';
import logoUrl from '../../assets/hse-perm-logo.svg';
import { useAuth } from '../../auth/AuthContext';
import Navigation from '../Navigation/Navigation';
import styles from './Header.module.css';

function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const fullName = user ? `${user.firstName} ${user.lastName}`.trim() : '';
  const initial = (user?.firstName || user?.login || '?').slice(0, 1).toUpperCase();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true, state: null });
  };

  return (
    <header className={styles.header}>
      <Link to="/booking" className={styles.logo} aria-label="Стирка в общежитии">
        <img src={logoUrl} alt="НИУ ВШЭ — Пермь" />
      </Link>

      <Navigation />

      <div className={styles.user}>
        <span className={styles.avatar} aria-hidden="true">
          {initial}
        </span>
        <span className={styles.name}>{fullName || user?.login}</span>
        <button className={styles.logoutButton} type="button" onClick={handleLogout}>
          Выйти
        </button>
      </div>
    </header>
  );
}

export default Header;
