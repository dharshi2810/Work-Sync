import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { getApiErrorMessage } from '../services/api';
import { calendarService } from '../services/reportService';
import { CalendarEventItem } from '../types';

const DAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarPage() {
  const today = new Date();
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth()); // 0-indexed
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    calendarService
      .getEvents()
      .then((items) => {
        if (active) {
          setEvents(items);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Failed to load calendar events.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const monthLabel = new Date(currentYear, currentMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const cells = useMemo(() => {
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
    const startWeekday = firstDayOfMonth.getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const prevMonthDays = new Date(currentYear, currentMonth, 0).getDate();

    const list: Array<{ day: number; iso: string; isCurrentMonth: boolean }> = [];

    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const dateObj = new Date(currentYear, currentMonth - 1, d);
      list.push({
        day: d,
        iso: dateObj.toISOString().slice(0, 10),
        isCurrentMonth: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const yyyy = currentYear;
      const mm = String(currentMonth + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      list.push({
        day: d,
        iso: `${yyyy}-${mm}-${dd}`,
        isCurrentMonth: true,
      });
    }

    const remaining = 7 - (list.length % 7);
    if (remaining < 7) {
      for (let d = 1; d <= remaining; d++) {
        const dateObj = new Date(currentYear, currentMonth + 1, d);
        list.push({
          day: d,
          iso: dateObj.toISOString().slice(0, 10),
          isCurrentMonth: false,
        });
      }
    }

    return list;
  }, [currentYear, currentMonth]);

  const todayIso = today.toISOString().slice(0, 10);

  const visibleCells = useMemo(() => {
    if (viewMode === 'month') return cells;
    const todayIndex = cells.findIndex((c) => c.iso === todayIso);
    const weekStart = todayIndex >= 0 ? Math.floor(todayIndex / 7) * 7 : 0;
    return cells.slice(weekStart, weekStart + 7);
  }, [cells, viewMode, todayIso]);

  const eventChipClass = (ev: CalendarEventItem) => {
    if (ev.status === 'Completed') return 'bg-success-container text-on-success-container';
    if (ev.type === 'project') {
      return 'bg-light-primary-container text-light-on-primary-container';
    }
    if (ev.priority === 'High') {
      return 'bg-warning-container text-on-warning-container';
    }
    return 'bg-info-container text-on-info-container';
  };

  return (
    <AppShell
      title="Calendar"
      subtitle="View project milestones, task deadlines and team schedules."
      headerActions={
        <div className="inline-flex p-1 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
          <button
            type="button"
            onClick={() => setViewMode('month')}
            className={
              viewMode === 'month'
                ? 'px-3 py-1.5 rounded-DEFAULT bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary'
                : 'px-3 py-1.5 rounded-DEFAULT text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }
          >
            <span className="font-label text-label-md">Month</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('week')}
            className={
              viewMode === 'week'
                ? 'px-3 py-1.5 rounded-DEFAULT bg-gradient-to-r from-brand-violet to-brand-pink text-light-on-primary'
                : 'px-3 py-1.5 rounded-DEFAULT text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }
          >
            <span className="font-label text-label-md">Week</span>
          </button>
        </div>
      }
    >
      {error && (
        <div className="p-gutter-md rounded-lg bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-body text-body-md">
          {error}
        </div>
      )}

      {/* Calendar Card */}
      <section className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-sm overflow-hidden">
        {/* Month Controls */}
        <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Previous month"
            className="w-8 h-8 rounded-DEFAULT flex items-center justify-center hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
              chevron_left
            </span>
          </button>
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            {monthLabel}
          </h2>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Next month"
            className="w-8 h-8 rounded-DEFAULT flex items-center justify-center hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
              chevron_right
            </span>
          </button>
        </div>

        {loading ? (
          <div className="h-96 animate-pulse" />
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-[680px]">
              {/* Day Headers */}
              <div className="grid grid-cols-7 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                {DAY_HEADERS.map((day) => (
                  <div
                    key={day}
                    className="py-2.5 text-center font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 divide-x divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {visibleCells.map((cell) => {
                  const dayEvents = events.filter((e) => e.date === cell.iso);
                  const isToday = cell.iso === todayIso;
                  return (
                    <div
                      key={cell.iso}
                      className={`min-h-[96px] p-2 flex flex-col gap-1 ${
                        isToday
                          ? 'bg-light-primary-container/25 dark:bg-dark-primary-container/20'
                          : !cell.isCurrentMonth
                            ? 'text-light-on-surface-variant/60 dark:text-dark-on-surface-variant/60'
                            : ''
                      }`}
                    >
                      <span
                        className={`font-body text-body-sm tabular-nums ${
                          isToday
                            ? 'font-label text-label-md text-brand-violet dark:text-dark-primary'
                            : ''
                        }`}
                      >
                        {cell.day}
                      </span>
                      {dayEvents.slice(0, 3).map((ev) => {
                        const targetId = ev.id.replace(/^(project|task)-/, '');
                        const linkTo =
                          ev.type === 'project' ? `/projects/${targetId}` : `/tasks/${targetId}`;
                        return (
                          <Link
                            key={ev.id}
                            to={linkTo}
                            title={`${ev.title} (${ev.status})`}
                            className={`px-2 py-0.5 rounded-sm font-label text-label-sm truncate hover:opacity-90 ${eventChipClass(
                              ev
                            )}`}
                          >
                            {ev.title}
                          </Link>
                        );
                      })}
                      {dayEvents.length > 3 && (
                        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          +{dayEvents.length - 3} more
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>
    </AppShell>
  );
}
