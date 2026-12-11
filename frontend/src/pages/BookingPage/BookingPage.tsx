import { useEffect, useMemo, useState } from 'react';
import { createBooking, getSlots } from '../../api/bookings';
import { ApiError, getErrorMessage } from '../../api/client';
import { getMachines } from '../../api/machines';
import { ErrorMessage } from '../../components/ErrorMessage';
import { formatDayLabel, formatTimeRange, getBookingDayKeys, isPastSlot } from '../../lib/date';
import { usePageTitle } from '../../lib/usePageTitle';
import type { Machine, Slot } from '../../types';
import styles from './BookingPage.module.css';

function statusLabel(slot: Slot, past: boolean): string {
  if (slot.status === 'broken') {
    return 'Сломана';
  }

  if (past) {
    return 'Прошло';
  }

  if (slot.status === 'mine') {
    return 'Моя';
  }

  if (slot.status === 'booked') {
    return 'Занято';
  }

  return 'Свободно';
}

function bookingErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'SLOT_TAKEN') {
      return 'Слот только что заняли. Выберите другой.';
    }

    if (error.code === 'MACHINE_UNAVAILABLE') {
      return 'Машинка недоступна для брони. Выберите другую.';
    }
  }

  return getErrorMessage(error);
}

function BookingPage() {
  usePageTitle('Бронирование');
  const dayKeys = useMemo(() => getBookingDayKeys(), []);
  const [selectedDate, setSelectedDate] = useState(dayKeys[0]);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [todayUnavailable, setTodayUnavailable] = useState(false);
  const [busySlot, setBusySlot] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError('');
    setNotice('');

    Promise.all([getMachines(), getSlots(selectedDate)])
      .then(([nextMachines, nextSlots]) => {
        if (!active) return;

        if (
          selectedDate === dayKeys[0] &&
          nextSlots.length > 0 &&
          nextSlots.every((slot) => isPastSlot(selectedDate, slot.start))
        ) {
          setTodayUnavailable(true);
          setSelectedDate(dayKeys[1]);
          return;
        }

        setMachines(nextMachines);
        setSlots(nextSlots);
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
  }, [selectedDate, reloadKey, dayKeys]);

  const timeColumns = useMemo(() => {
    const starts = [...new Set(slots.map((slot) => slot.start))].sort();

    return starts.map((start) => ({
      start,
      end: slots.find((slot) => slot.start === start)?.end ?? '',
    }));
  }, [slots]);

  const slotMap = useMemo(
    () => new Map(slots.map((slot) => [`${slot.machineId}|${slot.start}`, slot])),
    [slots],
  );

  async function refreshSlots() {
    try {
      setSlots(await getSlots(selectedDate));
    } catch {
      // Keep the original message on screen; «Повторить» reloads the whole day.
    }
  }

  async function handleBook(machine: Machine, slot: Slot) {
    const key = `${slot.machineId}|${slot.start}`;

    if (busySlot || slot.status !== 'free' || isPastSlot(selectedDate, slot.start)) {
      return;
    }

    setBusySlot(key);
    setError('');
    setNotice('');

    try {
      await createBooking({ machineId: machine.id, date: selectedDate, start: slot.start });
      setNotice(`${machine.name}, ${formatTimeRange(slot.start, slot.end)} — забронировано.`);
      await refreshSlots();
    } catch (bookError) {
      setError(bookingErrorMessage(bookError));
      await refreshSlots();
    } finally {
      setBusySlot(null);
    }
  }

  const isEmpty = !loading && (machines.length === 0 || timeColumns.length === 0);

  return (
    <main className={styles.page}>
      <header className={styles.pageHeader}>
        <p className={styles.kicker}>Расписание</p>
        <h1 className={styles.title}>Бронирование</h1>
        <p className={styles.subtitle}>Выберите день и свободный слот.</p>
      </header>

      <div className={styles.dayPicker} role="group" aria-label="Выбор дня">
        {dayKeys.map((day) => {
          const unavailable = day === dayKeys[0] && todayUnavailable;
          const className = [
            styles.dayButton,
            selectedDate === day ? styles.dayButtonActive : '',
            unavailable ? styles.dayButtonDisabled : '',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <button
              key={day}
              type="button"
              className={className}
              aria-pressed={selectedDate === day}
              aria-disabled={unavailable || undefined}
              aria-describedby={unavailable ? 'today-unavailable' : undefined}
              onClick={() => {
                if (!unavailable) {
                  setSelectedDate(day);
                }
              }}
            >
              {formatDayLabel(day)}
            </button>
          );
        })}
      </div>

      {todayUnavailable && (
        <p className={styles.dayHint} id="today-unavailable">
          Сегодня бронировать уже нельзя: все слоты прошли. Выберите другой день.
        </p>
      )}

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
      ) : error ? null : isEmpty ? (
        <p className={styles.hint}>
          {machines.length === 0 ? 'Машинок пока нет.' : 'На этот день слотов нет.'}
        </p>
      ) : (
        <>
          <ul className={styles.legend} aria-label="Обозначения слотов">
            <li>
              <span className={`${styles.legendMark} ${styles.freeMark}`} aria-hidden="true" />
              Свободно
            </li>
            <li>
              <span className={`${styles.legendMark} ${styles.bookedMark}`} aria-hidden="true" />
              Занято
            </li>
            <li>
              <span className={`${styles.legendMark} ${styles.mineMark}`} aria-hidden="true" />
              Моя бронь
            </li>
            <li>
              <span className={`${styles.legendMark} ${styles.brokenMark}`} aria-hidden="true" />
              Сломана
            </li>
          </ul>

          <div
            className={styles.tableWrap}
            role="region"
            aria-labelledby="booking-grid-caption"
            tabIndex={0}
          >
            <table className={styles.grid}>
              <caption id="booking-grid-caption" className={styles.caption}>
                Слоты стирки на {formatDayLabel(selectedDate)}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Машинка</th>
                  {timeColumns.map((column) => (
                    <th key={column.start} scope="col">
                      <span>{column.start}</span>
                      <small>{column.end}</small>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {machines.map((machine) => (
                  <tr
                    key={machine.id}
                    className={machine.status === 'broken' ? styles.machineRowBroken : undefined}
                  >
                    <th scope="row" className={styles.machineCell}>
                      <span>{machine.name}</span>
                      <small>
                        {machine.floor} этаж
                        {machine.status === 'broken' ? ' · сломана' : ''}
                      </small>
                    </th>
                    {timeColumns.map((column) => {
                      const slot = slotMap.get(`${machine.id}|${column.start}`);

                      if (!slot) {
                        return <td key={column.start} />;
                      }

                      const past = isPastSlot(selectedDate, slot.start);
                      const key = `${slot.machineId}|${slot.start}`;
                      const disabled = past || slot.status !== 'free' || busySlot !== null;
                      const label = statusLabel(slot, past);
                      const className = [
                        styles.slot,
                        slot.status === 'booked' ? styles.slotBooked : '',
                        slot.status === 'mine' ? styles.slotMine : '',
                        slot.status === 'broken' ? styles.slotBroken : '',
                        past ? styles.slotPast : '',
                        busySlot === key ? styles.slotBusy : '',
                      ]
                        .filter(Boolean)
                        .join(' ');

                      return (
                        <td key={column.start}>
                          <button
                            type="button"
                            className={className}
                            disabled={disabled}
                            onClick={() => void handleBook(machine, slot)}
                            aria-label={`${machine.name}, ${formatTimeRange(slot.start, slot.end)}: ${label}`}
                          >
                            <span>{label}</span>
                            <small>{formatTimeRange(slot.start, slot.end)}</small>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}

export default BookingPage;
