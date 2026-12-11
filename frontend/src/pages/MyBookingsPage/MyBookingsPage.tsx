import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cancelBooking, getMyBookings } from '../../api/bookings';
import { getErrorMessage } from '../../api/client';
import { getNotifications, markNotificationsRead } from '../../api/notifications';
import { ErrorMessage } from '../../components/ErrorMessage';
import { formatLongDate, formatTimeRange } from '../../lib/date';
import { usePageTitle } from '../../lib/usePageTitle';
import type { AppNotification, Booking } from '../../types';
import styles from './MyBookingsPage.module.css';

function MyBookingsPage() {
  usePageTitle('Мои брони');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [markingRead, setMarkingRead] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError('');

    // Notifications are secondary: an old API without the endpoint must not
    // hide the student's active bookings.
    Promise.all([getMyBookings(), getNotifications().catch(() => [])])
      .then(([nextBookings, nextNotifications]) => {
        if (!active) return;
        setBookings(nextBookings);
        setNotifications(nextNotifications);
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

  async function handleMarkRead() {
    setMarkingRead(true);
    setError('');

    try {
      await markNotificationsRead();
      setNotifications((current) =>
        current.map((item) => (item.readAt ? item : { ...item, readAt: new Date().toISOString() })),
      );
    } catch (readError) {
      setError(getErrorMessage(readError));
    } finally {
      setMarkingRead(false);
    }
  }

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

  const unreadCount = notifications.filter((item) => !item.readAt).length;

  return (
    <main className={styles.page}>
      <header className={styles.pageHeader}>
        <p className={styles.kicker}>Личный кабинет</p>
        <h1 className={styles.title}>Мои брони</h1>
        <p className={styles.subtitle}>Активные записи на стирку и уведомления об отмене.</p>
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

      {!loading && notifications.length > 0 && (
        <section className={styles.notifications} aria-labelledby="notifications-title">
          <div className={styles.notificationsHeader}>
            <h2 id="notifications-title" className={styles.sectionTitle}>
              Уведомления
            </h2>
            {unreadCount > 0 && (
              <button
                type="button"
                className={styles.readButton}
                onClick={() => void handleMarkRead()}
                disabled={markingRead}
              >
                {markingRead ? 'Отмечаем…' : 'Отметить прочитанными'}
              </button>
            )}
          </div>
          <ul className={styles.notificationList}>
            {notifications.map((item) => (
              <li
                key={item.id}
                className={`${styles.notification} ${item.readAt ? '' : styles.notificationUnread}`}
              >
                <div className={styles.notificationText}>
                  <p className={styles.notificationReason}>{item.reason}</p>
                  <p className={styles.notificationDetails}>
                    {item.machineName}, {formatLongDate(item.date)},{' '}
                    {formatTimeRange(item.start, item.end)}
                  </p>
                </div>
                {!item.readAt && <span className={styles.unreadLabel}>Новое</span>}
              </li>
            ))}
          </ul>
        </section>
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
                aria-label={`Отменить бронь: ${booking.machineName}, ${formatLongDate(
                  booking.date,
                )}, ${formatTimeRange(booking.start, booking.end)}`}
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
