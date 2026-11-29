import { useState } from 'react';
import { useBooking } from '../../context/BookingContext';
import styles from './BookingPage.module.css';

function BookingPage() {
  const { slots, bookSlot } = useBooking();
  const [onlyFree, setOnlyFree] = useState(false);

  // если галочка стоит, оставляем только свободные слоты
  const visibleSlots = onlyFree ? slots.filter((slot) => slot.status === 'free') : slots;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Слоты стирки</h1>
        <p className={styles.subtitle}>Выберите свободную машинку и время</p>
        <label className={styles.filter}>
          <input
            type="checkbox"
            checked={onlyFree}
            onChange={(event) => setOnlyFree(event.target.checked)}
          />
          Только свободные
        </label>
      </header>

      {visibleSlots.length === 0 ? (
        <p className={styles.empty}>Подходящих слотов нет.</p>
      ) : (
        <div className={styles.grid}>
          {visibleSlots.map((slot) => {
            const isFree = slot.status === 'free';
            const isMine = slot.bookedBy === 'Вы';

            return (
              <article
                key={slot.id}
                className={`${styles.card} ${isFree ? '' : styles.cardBooked}`}
              >
                <div className={styles.top}>
                  <span className={styles.machine}>{slot.machineName}</span>
                  <span className={styles.floor}>{slot.floor}</span>
                </div>

                <div className={styles.time}>
                  {slot.date}, {slot.timeRange}
                </div>

                {isFree ? (
                  <button
                    type="button"
                    className={styles.bookButton}
                    onClick={() => bookSlot(slot.id)}
                  >
                    Забронировать
                  </button>
                ) : (
                  <div className={`${styles.status} ${isMine ? styles.statusMine : ''}`}>
                    {isMine ? 'Ваша бронь' : 'Занято'}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default BookingPage;
