import { Link } from 'react-router-dom';
import styles from './NotFound.module.css';

function NotFound() {
  return (
    <main className={styles.notFound}>
      <h1>404</h1>
      <h2>Страница не найдена</h2>
      <p>Запрашиваемая страница не существует или была перемещена.</p>
      <Link to="/booking" className={styles.link}>
        Перейти к бронированию
      </Link>
    </main>
  );
}

export default NotFound;
