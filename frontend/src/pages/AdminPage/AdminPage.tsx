import { useEffect, useState } from 'react';

import {
  getAdminPageData,
  type AdminBooking,
  type AdminMachine,
  type MachineStatus,
} from '../../api/admin';
import styles from './AdminPage.module.css';

function nextStatus(status: MachineStatus): MachineStatus {
  return status === 'working' ? 'broken' : 'working';
}

function statusLabel(status: MachineStatus): string {
  return status === 'working' ? 'Работает' : 'Сломана';
}

export function AdminPage() {
  const [machines, setMachines] = useState<AdminMachine[]>([]);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    getAdminPageData()
      .then((data) => {
        if (!active) return;
        setMachines(data.machines);
        setBookings(data.bookings);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError('Не удалось загрузить данные админки.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function toggleMachine(id: string) {
    setMachines((current) =>
      current.map((machine) =>
        machine.id === id ? { ...machine, status: nextStatus(machine.status) } : machine,
      ),
    );
  }

  function cancelBooking(id: string) {
    setBookings((current) => current.filter((booking) => booking.id !== id));
  }

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Админка</h1>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {loading && <p className={styles.hint}>Загрузка…</p>}

      {!loading && !error && (
        <>
          <section className={styles.section} aria-labelledby="admin-machines">
            <h2 id="admin-machines" className={styles.sectionTitle}>
              Машинки
            </h2>
            {machines.length === 0 ? (
              <p className={styles.hint}>Машинок пока нет.</p>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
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
                        <td>{machine.label}</td>
                        <td>{machine.floor}</td>
                        <td className={machine.status === 'broken' ? styles.broken : undefined}>
                          {statusLabel(machine.status)}
                        </td>
                        <td>
                          <button
                            type="button"
                            className={styles.button}
                            onClick={() => toggleMachine(machine.id)}
                            aria-label={`${machine.label}: ${statusLabel(machine.status)}. Изменить статус`}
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
              <div className={styles.tableWrap}>
                <table className={styles.table}>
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
                        <td>{booking.machineLabel}</td>
                        <td>{booking.date}</td>
                        <td>{booking.slotStart}</td>
                        <td>{booking.guestName}</td>
                        <td>{booking.room}</td>
                        <td>
                          <button
                            type="button"
                            className={`${styles.button} ${styles.danger}`}
                            onClick={() => cancelBooking(booking.id)}
                            aria-label={`Отменить бронь: ${booking.guestName}, ${booking.date}, ${booking.slotStart}`}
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
