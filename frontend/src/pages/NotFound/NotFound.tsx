import { Link } from 'react-router-dom';
import { usePageTitle } from '../../lib/usePageTitle';
import styles from './NotFound.module.css';

function NotFound() {
  usePageTitle('Страница не найдена');

  return (
    <main className={styles.notFound}>
      <p className={styles.code}>404</p>
      <h1>Страница не найдена</h1>
      <p className={styles.text}>Запрашиваемая страница не существует или была перемещена.</p>
      <Link to="/booking" className={styles.link}>
        Перейти к бронированию
      </Link>
    </main>
  );
}

export default NotFound;
