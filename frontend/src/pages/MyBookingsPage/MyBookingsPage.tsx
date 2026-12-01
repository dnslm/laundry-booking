import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cancelBooking, getMyBookings } from '../../api/bookings';
import { getErrorMessage } from '../../api/client';
import { ErrorMessage } from '../../components/ErrorMessage';
import { formatLongDate, formatTimeRange } from '../../lib/date';
import type { Booking } from '../../types';
import styles from './MyBookingsPage.module.css';

function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError('');

    getMyBookings()
      .then((nextBookings) => {
        if (!active) return;
        setBookings(nextBookings);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setError(getErrorMessage(loadError));
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  async function handleCancel(booking: Booking) {
    if (!window.confirm('Отменить эту бронь?')) {
      return;
    }

    setCancellingId(booking.id);
    setError('');
    setNotice('');

    try {
      await cancelBooking(booking.id);
      setBookings((current) => current.filter((item) => item.id !== booking.id));
      setNotice('Бронь отменена.');
    } catch (cancelError) {
      setError(getErrorMessage(cancelError));
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.pageHeader}>
        <p className={styles.kicker}>Личный кабинет</p>
        <h1 className={styles.title}>Мои брони</h1>
        <p className={styles.subtitle}>Активные записи на стирку.</p>
      </header>

      {notice && (
        <p className={styles.notice} role="status">
          {notice}
        </p>
      )}

      {error && (
        <div className={styles.errorBlock}>
          <ErrorMessage>{error}</ErrorMessage>
          <button
            type="button"
            className={styles.retry}
            onClick={() => setReloadKey((value) => value + 1)}
          >
            Повторить
          </button>
        </div>
      )}

      {loading ? (
        <p className={styles.hint}>Загрузка…</p>
      ) : error ? null : bookings.length === 0 ? (
        <p className={styles.hint}>
          Активных броней нет. <Link to="/booking">Выбрать слот</Link>
        </p>
      ) : (
        <ul className={styles.list}>
          {bookings.map((booking) => (
            <li key={booking.id} className={styles.row}>
              <div className={styles.info}>
                <p className={styles.machine}>{booking.machineName}</p>
                <p className={styles.time}>
                  {formatLongDate(booking.date)}, {formatTimeRange(booking.start, booking.end)}
                </p>
              </div>
              <button
                type="button"
                className={styles.cancelButton}
                onClick={() => void handleCancel(booking)}
                disabled={cancellingId !== null}
              >
                {cancellingId === booking.id ? 'Отмена…' : 'Отменить'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

export default MyBookingsPage;
