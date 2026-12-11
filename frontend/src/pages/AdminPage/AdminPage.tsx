import { useEffect, useState } from 'react';
import { cancelAnyBooking, getAdminData, setMachineStatus } from '../../api/admin';
import { getErrorMessage } from '../../api/client';
import { ErrorMessage } from '../../components/ErrorMessage';
import { formatLongDate, formatTimeRange } from '../../lib/date';
import { usePageTitle } from '../../lib/usePageTitle';
import type { AdminBooking, Machine, MachineStatus } from '../../types';
import styles from './AdminPage.module.css';

function nextStatus(status: MachineStatus): MachineStatus {
  return status === 'working' ? 'broken' : 'working';
}

function statusLabel(status: MachineStatus): string {
  return status === 'working' ? 'Работает' : 'Сломана';
}

function AdminPage() {
  usePageTitle('Администрирование');
  const [machines, setMachines] = useState<Machine[]>([]);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError('');

    getAdminData()
      .then((data) => {
        if (!active) return;
        setMachines(data.machines);
        setBookings(data.bookings);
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

  async function handleToggleMachine(machine: Machine) {
    const key = `machine-${machine.id}`;

    setBusyKey(key);
    setError('');
    setNotice('');

    try {
      const result = await setMachineStatus(machine.id, nextStatus(machine.status));
      const data = await getAdminData();
      setMachines(data.machines);
      setBookings(data.bookings);

      const cancelled =
        result.cancelledBookings > 0
          ? ` Автоматически отменено броней: ${result.cancelledBookings}.`
          : '';
      setNotice(`${result.name}: ${statusLabel(result.status).toLowerCase()}.${cancelled}`);
    } catch (toggleError) {
      setError(getErrorMessage(toggleError));
    } finally {
      setBusyKey(null);
    }
  }

  async function handleCancelBooking(booking: AdminBooking) {
    const reason = window.prompt(
      'Отменить бронь? Причина для пользователя (можно оставить пустой):',
      '',
    );

    if (reason === null) {
      return;
    }

    const key = `booking-${booking.id}`;
    setBusyKey(key);
    setError('');
    setNotice('');

    try {
      await cancelAnyBooking(booking.id, reason.trim() || undefined);
      setBookings((current) => current.filter((item) => item.id !== booking.id));
      setNotice('Бронь отменена. Пользователь увидит уведомление в личном кабинете.');
    } catch (cancelError) {
      setError(getErrorMessage(cancelError));
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.pageHeader}>
        <p className={styles.kicker}>Администрирование</p>
        <h1 className={styles.title}>Админка</h1>
        <p className={styles.subtitle}>Машинки и брони общежития.</p>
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
      ) : error ? null : (
        <>
          <section className={styles.section} aria-labelledby="admin-machines">
            <h2 id="admin-machines" className={styles.sectionTitle}>
              Машинки
            </h2>
            {machines.length === 0 ? (
              <p className={styles.hint}>Машинок пока нет.</p>
            ) : (
              <div
                className={styles.tableWrap}
                role="region"
                aria-labelledby="admin-machines-caption"
                tabIndex={0}
              >
                <table className={styles.table}>
                  <caption className="visually-hidden" id="admin-machines-caption">
                    Машинки общежития
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Машинка</th>
                      <th scope="col">Этаж</th>
                      <th scope="col">Статус</th>
                      <th scope="col">Действие</th>
                    </tr>
                  </thead>
                  <tbody>
                    {machines.map((machine) => (
                      <tr key={machine.id}>
                        <td>{machine.name}</td>
                        <td>{machine.floor}</td>
                        <td className={machine.status === 'broken' ? styles.broken : undefined}>
                          {statusLabel(machine.status)}
                        </td>
                        <td>
                          <button
                            type="button"
                            className={styles.button}
                            onClick={() => void handleToggleMachine(machine)}
                            disabled={busyKey !== null}
                          >
                            {machine.status === 'working'
                              ? 'Отметить сломанной'
                              : 'Отметить рабочей'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className={styles.section} aria-labelledby="admin-bookings">
            <h2 id="admin-bookings" className={styles.sectionTitle}>
              Все брони
            </h2>
            {bookings.length === 0 ? (
              <p className={styles.hint}>Броней пока нет.</p>
            ) : (
              <div
                className={styles.tableWrap}
                role="region"
                aria-labelledby="admin-bookings-caption"
                tabIndex={0}
              >
                <table className={styles.table}>
                  <caption className="visually-hidden" id="admin-bookings-caption">
                    Все брони общежития
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Машинка</th>
                      <th scope="col">Дата</th>
                      <th scope="col">Время</th>
                      <th scope="col">Житель</th>
                      <th scope="col">Комната</th>
                      <th scope="col">Действие</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((booking) => (
                      <tr key={booking.id}>
                        <td>{booking.machineName}</td>
                        <td>{formatLongDate(booking.date)}</td>
                        <td>{formatTimeRange(booking.start, booking.end)}</td>
                        <td>{booking.userName}</td>
                        <td>{booking.room}</td>
                        <td>
                          <button
                            type="button"
                            className={`${styles.button} ${styles.danger}`}
                            onClick={() => void handleCancelBooking(booking)}
                            disabled={busyKey !== null}
                            aria-label={`Отменить бронь: ${booking.machineName}, ${formatLongDate(
                              booking.date,
                            )}, ${formatTimeRange(booking.start, booking.end)}, ${booking.userName}`}
                          >
                            Отменить
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}

export default AdminPage;
