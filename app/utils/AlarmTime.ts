import { AlarmItem } from '../types';

// Dayekup weekday numbering: 0 = Mon ... 6 = Sun.
export const dayekupDay = (date: Date): number => (date.getDay() + 6) % 7;

// 12-hour clock to 24-hour: 12 AM = 0, 12 PM = 12.
export function to24Hour(hour: number, period: 'AM' | 'PM'): number {
  if (period === 'PM' && hour < 12) {
    return hour + 12;
  }
  if (period === 'AM' && hour === 12) {
    return 0;
  }
  return hour;
}

// Next occurrence of hour:minute strictly after `now`, optionally limited to `repeatDays`
// (empty = any day). The wall-clock time is rebuilt for every candidate day, so a daylight-saving
// jump on one day never shifts the alarm on the following days. Mirrors AlarmTime.kt.
export function nextOccurrence(
  hour: number,
  minute: number,
  repeatDays: number[],
  now: number,
): number | null {
  for (let i = 0; i < 370; i++) {
    const candidate = new Date(now);
    candidate.setDate(candidate.getDate() + i);
    candidate.setHours(hour, minute, 0, 0);
    if (
      candidate.getTime() > now &&
      (repeatDays.length === 0 || repeatDays.includes(dayekupDay(candidate)))
    ) {
      return candidate.getTime();
    }
  }
  return null;
}

// Next trigger strictly after `now` for a repeating alarm, keeping the wall-clock time of
// `previousTrigger` unless hour/minute are given. Null for one-time alarms. Mirrors AlarmTime.kt.
export function nextRepeatTrigger(
  previousTrigger: number,
  repeatDays: number[],
  now: number,
  hour: number = -1,
  minute: number = -1,
): number | null {
  if (repeatDays.length === 0) {
    return null;
  }
  const previous = new Date(previousTrigger);
  return nextOccurrence(
    hour >= 0 ? hour : previous.getHours(),
    minute >= 0 ? minute : previous.getMinutes(),
    repeatDays,
    now,
  );
}

// When an alarm should ring next, as a timestamp. Alarms that repeat on every day (or on none)
// ring at the next occurrence of their time.
export function calculateNextTriggerTimestamp(
  alarm: AlarmItem,
  fromDate: Date = new Date(),
): number {
  const hour = to24Hour(parseInt(alarm.hour, 10), alarm.period);
  const minute = parseInt(alarm.minute, 10);
  const repeatDays =
    alarm.repeatDays && alarm.repeatDays.length < 7 ? alarm.repeatDays : [];
  const next = nextOccurrence(hour, minute, repeatDays, fromDate.getTime());
  if (next !== null) {
    return next;
  }
  // Unreachable for valid input (some day always matches within a week); never return the past.
  return fromDate.getTime() + 24 * 60 * 60 * 1000;
}
