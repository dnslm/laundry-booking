import { Link } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import styles from './MyBookingsPage.module.css';

function MyBookingsPage() {
  const { slots, cancelSlot } = useBooking();

  const mySlots = slots.filter((slot) => slot.bookedBy === 'Вы');

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Мои бронирования</h1>
        <p className={styles.subtitle}>Ваши активные записи на стирку</p>
      </header>

      {mySlots.length === 0 ? (
        <p className={styles.empty}>
          У вас пока нет броней. <Link to="/booking">Перейти к выбору машинки</Link>
        </p>
      ) : (
        <ul className={styles.list}>
          {mySlots.map((slot) => (
            <li key={slot.id} className={styles.card}>
              <div>
                <div className={styles.machine}>
                  {slot.machineName} <span className={styles.floor}>({slot.floor})</span>
                </div>
                <div className={styles.time}>
                  {slot.date}, {slot.timeRange}
                </div>
              </div>

              <button
                type="button"
                className={styles.cancelButton}
                onClick={() => cancelSlot(slot.id)}
              >
                Отменить
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

export default MyBookingsPage;
