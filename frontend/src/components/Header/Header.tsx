import { Link } from 'react-router-dom';
import Navigation from '../Navigation/Navigation';
import styles from './Header.module.css';

function Header() {
  const handleLogout = () => {
    alert('Выход из аккаунта пока не подключён.');
  };

  return (
    <header className={styles.header}>
      <Link to="/booking" className={styles.logo}>
        Laundry Booking
      </Link>

      <Navigation />

      <div className={styles.user}>
        <span className={styles.avatar}>Г</span>
        <span>Гость</span>

        <button className={styles.logoutButton} type="button" onClick={handleLogout}>
          Выйти
        </button>
      </div>
    </header>
  );
}

export default Header;
