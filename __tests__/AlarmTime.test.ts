import {
  calculateNextTriggerTimestamp,
  dayekupDay,
  nextOccurrence,
  nextRepeatTrigger,
  to24Hour,
} from '../app/utils/AlarmTime';
import { AlarmItem } from '../app/types';

// Timezone is fixed in jest.timezone.js (America/New_York) so DST cases are deterministic.
const makeAlarm = (overrides: Partial<AlarmItem>): AlarmItem => ({
  id: 'a1',
  hour: '07',
  minute: '00',
  period: 'AM',
  title: 'Test',
  enabled: true,
  repeatDays: [],
  motivationalQuote: '',
  challengeType: 'math',
  difficulty: 'easy',
  createdAt: '',
  updatedAt: '',
  ...overrides,
});

const local = (y: number, mo: number, d: number, h = 0, mi = 0) =>
  new Date(y, mo - 1, d, h, mi, 0, 0);

describe('to24Hour', () => {
  it('maps 12 AM to 0 and 12 PM to 12', () => {
    expect(to24Hour(12, 'AM')).toBe(0);
    expect(to24Hour(12, 'PM')).toBe(12);
  });
  it('maps ordinary hours', () => {
    expect(to24Hour(1, 'AM')).toBe(1);
    expect(to24Hour(11, 'AM')).toBe(11);
    expect(to24Hour(1, 'PM')).toBe(13);
    expect(to24Hour(11, 'PM')).toBe(23);
  });
});

describe('dayekupDay', () => {
  it('uses 0 = Monday ... 6 = Sunday', () => {
    expect(dayekupDay(local(2026, 1, 5))).toBe(0); // Monday
    expect(dayekupDay(local(2026, 1, 11))).toBe(6); // Sunday
  });
});

describe('calculateNextTriggerTimestamp', () => {
  it('rings later today when the time is still ahead', () => {
    const from = local(2026, 3, 10, 6, 0);
    const ts = calculateNextTriggerTimestamp(makeAlarm({ hour: '07', minute: '00' }), from);
    expect(new Date(ts)).toEqual(local(2026, 3, 10, 7, 0));
  });

  it('rings tomorrow when the time already passed', () => {
    const from = local(2026, 3, 10, 8, 0);
    const ts = calculateNextTriggerTimestamp(makeAlarm({}), from);
    expect(new Date(ts)).toEqual(local(2026, 3, 11, 7, 0));
  });

  it('rings tomorrow when the time is exactly now (strictly after)', () => {
    const from = local(2026, 3, 10, 7, 0);
    const ts = calculateNextTriggerTimestamp(makeAlarm({}), from);
    expect(new Date(ts)).toEqual(local(2026, 3, 11, 7, 0));
  });

  it('handles 12:00 AM as midnight', () => {
    const from = local(2026, 3, 10, 23, 30);
    const ts = calculateNextTriggerTimestamp(makeAlarm({ hour: '12', minute: '00', period: 'AM' }), from);
    expect(new Date(ts)).toEqual(local(2026, 3, 11, 0, 0));
  });

  it('handles 12:00 PM as noon', () => {
    const from = local(2026, 3, 10, 9, 0);
    const ts = calculateNextTriggerTimestamp(makeAlarm({ hour: '12', minute: '00', period: 'PM' }), from);
    expect(new Date(ts)).toEqual(local(2026, 3, 10, 12, 0));
  });

  it('handles 12:30 AM and 12:30 PM', () => {
    const from = local(2026, 3, 10, 0, 0);
    expect(new Date(calculateNextTriggerTimestamp(makeAlarm({ hour: '12', minute: '30', period: 'AM' }), from))).toEqual(local(2026, 3, 10, 0, 30));
    expect(new Date(calculateNextTriggerTimestamp(makeAlarm({ hour: '12', minute: '30', period: 'PM' }), from))).toEqual(local(2026, 3, 10, 12, 30));
  });

  it('picks the next selected weekday (Mon, Wed, Fri)', () => {
    // Tuesday 10 March 2026, after the alarm time -> next is Wednesday.
    const from = local(2026, 3, 10, 8, 0);
    const ts = calculateNextTriggerTimestamp(makeAlarm({ repeatDays: [0, 2, 4] }), from);
    expect(new Date(ts)).toEqual(local(2026, 3, 11, 7, 0));
  });

  it('skips the weekend for a weekday alarm (Friday evening -> Monday)', () => {
    const from = local(2026, 3, 13, 20, 0); // Friday
    const ts = calculateNextTriggerTimestamp(makeAlarm({ repeatDays: [0, 1, 2, 3, 4] }), from);
    expect(new Date(ts)).toEqual(local(2026, 3, 16, 7, 0));
  });

  it('uses today when today is a selected day and the time is ahead', () => {
    const from = local(2026, 3, 10, 6, 0); // Tuesday
    const ts = calculateNextTriggerTimestamp(makeAlarm({ repeatDays: [1] }), from);
    expect(new Date(ts)).toEqual(local(2026, 3, 10, 7, 0));
  });

  it('waits a full week when the only selected day is today and the time passed', () => {
    const from = local(2026, 3, 10, 8, 0); // Tuesday
    const ts = calculateNextTriggerTimestamp(makeAlarm({ repeatDays: [1] }), from);
    expect(new Date(ts)).toEqual(local(2026, 3, 17, 7, 0));
  });

  it('treats all 7 days like a daily alarm', () => {
    const from = local(2026, 3, 10, 8, 0);
    const ts = calculateNextTriggerTimestamp(makeAlarm({ repeatDays: [0, 1, 2, 3, 4, 5, 6] }), from);
    expect(new Date(ts)).toEqual(local(2026, 3, 11, 7, 0));
  });

  it('crosses a month end (31 Jan -> 1 Feb)', () => {
    const from = local(2026, 1, 31, 8, 0);
    const ts = calculateNextTriggerTimestamp(makeAlarm({}), from);
    expect(new Date(ts)).toEqual(local(2026, 2, 1, 7, 0));
  });

  it('crosses a year end (31 Dec -> 1 Jan)', () => {
    const from = local(2026, 12, 31, 23, 59);
    const ts = calculateNextTriggerTimestamp(makeAlarm({}), from);
    expect(new Date(ts)).toEqual(local(2027, 1, 1, 7, 0));
  });

  it('handles 29 February in a leap year', () => {
    const from = local(2028, 2, 28, 8, 0);
    const ts = calculateNextTriggerTimestamp(makeAlarm({}), from);
    expect(new Date(ts)).toEqual(local(2028, 2, 29, 7, 0));
  });

  it('keeps the wall-clock time across the spring-forward change (US, 8 Mar 2026)', () => {
    // Saturday 7 Mar 07:00 -> Sunday 8 Mar 07:00 is only 23 real hours later.
    const from = local(2026, 3, 7, 8, 0);
    const ts = calculateNextTriggerTimestamp(makeAlarm({ repeatDays: [6] }), from); // Sunday
    expect(new Date(ts)).toEqual(local(2026, 3, 8, 7, 0));
    expect(new Date(ts).getHours()).toBe(7);
  });

  it('keeps the wall-clock time across the fall-back change (US, 1 Nov 2026)', () => {
    const from = local(2026, 10, 31, 8, 0);
    const ts = calculateNextTriggerTimestamp(makeAlarm({ repeatDays: [6] }), from); // Sunday 1 Nov
    expect(new Date(ts)).toEqual(local(2026, 11, 1, 7, 0));
    expect(new Date(ts).getHours()).toBe(7);
  });

  it('a repeat-day candidate several days after a DST change is still at 07:00', () => {
    // From Friday 6 Mar after 07:00, next Tuesday crosses the 8 Mar change.
    const from = local(2026, 3, 6, 8, 0);
    const ts = calculateNextTriggerTimestamp(makeAlarm({ repeatDays: [1] }), from); // Tuesday 10 Mar
    expect(new Date(ts)).toEqual(local(2026, 3, 10, 7, 0));
  });
});

describe('test environment', () => {
  it('runs in a timezone with daylight saving (guards the DST cases below)', () => {
    expect(local(2026, 1, 15).getTimezoneOffset()).not.toBe(local(2026, 7, 15).getTimezoneOffset());
    // 02:30 does not exist on 8 Mar 2026: the clock jumps to 03:30.
    expect(local(2026, 3, 8, 2, 30).getHours()).toBe(3);
  });
});

describe('nextOccurrence', () => {
  it('finds a matching day within a week for any single weekday', () => {
    const now = local(2026, 3, 10, 8, 0).getTime();
    for (let day = 0; day < 7; day++) {
      expect(nextOccurrence(7, 0, [day], now)).not.toBeNull();
    }
  });
});

describe('nextRepeatTrigger (re-arm after a ring)', () => {
  const T = (y: number, mo: number, d: number, h = 7, mi = 0) => local(y, mo, d, h, mi).getTime();

  it('returns null for one-time alarms', () => {
    expect(nextRepeatTrigger(T(2026, 3, 10), [], T(2026, 3, 10))).toBeNull();
  });

  it('advances to the next selected day, strictly after now', () => {
    // Mon+Wed alarm just rang Monday 9 Mar 07:00 -> Wednesday 11 Mar.
    const rang = T(2026, 3, 9);
    expect(nextRepeatTrigger(rang, [0, 2], rang + 1000)).toBe(T(2026, 3, 11));
  });

  it('daily alarm advances exactly one wall-clock day', () => {
    const rang = T(2026, 3, 9);
    expect(nextRepeatTrigger(rang, [0, 1, 2, 3, 4, 5, 6], rang + 500)).toBe(T(2026, 3, 10));
  });

  it('wraps from Sunday to Monday', () => {
    const rang = T(2026, 3, 15); // Sunday
    expect(nextRepeatTrigger(rang, [6, 0], rang + 500)).toBe(T(2026, 3, 16));
  });

  it('single weekday: next trigger is exactly a week later', () => {
    const rang = T(2026, 3, 9);
    expect(nextRepeatTrigger(rang, [0], rang + 500)).toBe(T(2026, 3, 16));
  });

  it('month edge: Sat 28 Feb -> Sun 1 Mar (2026 is not a leap year)', () => {
    const rang = T(2026, 2, 28);
    expect(nextRepeatTrigger(rang, [5, 6], rang + 500)).toBe(T(2026, 3, 1));
  });

  it('year edge: Thu 31 Dec 2026 -> Fri 1 Jan 2027', () => {
    const rang = T(2026, 12, 31);
    expect(nextRepeatTrigger(rang, [3, 4], rang + 500)).toBe(T(2027, 1, 1));
  });

  it('midnight alarm (00:00) advances a day', () => {
    const rang = T(2026, 3, 9, 0, 0);
    expect(nextRepeatTrigger(rang, [0, 1, 2, 3, 4, 5, 6], rang + 500)).toBe(T(2026, 3, 10, 0, 0));
  });

  it('23:59 alarm rolls into the next day', () => {
    const rang = T(2026, 3, 9, 23, 59);
    expect(nextRepeatTrigger(rang, [0, 1, 2, 3, 4, 5, 6], rang + 500)).toBe(T(2026, 3, 10, 23, 59));
  });

  it('does not drift after the spring-forward gap when the chosen time is known', () => {
    // 02:30 does not exist on Sun 8 Mar 2026 (US). The alarm that day rings at 03:30,
    // but the next day must go back to 02:30 because hour/minute are passed explicitly.
    const rangInGap = T(2026, 3, 8, 3, 30);
    const next = nextRepeatTrigger(rangInGap, [0, 1, 2, 3, 4, 5, 6], rangInGap + 500, 2, 30);
    expect(next).toBe(T(2026, 3, 9, 2, 30));
  });

  it('without the stored wall-clock time it follows the previous trigger (documented limit)', () => {
    const rangInGap = T(2026, 3, 8, 3, 30);
    const next = nextRepeatTrigger(rangInGap, [0, 1, 2, 3, 4, 5, 6], rangInGap + 500);
    expect(next).toBe(T(2026, 3, 9, 3, 30));
  });

  it('fall-back day: next day keeps the wall-clock time', () => {
    const rang = T(2026, 11, 1, 7, 0); // 1 Nov, clocks went back at 02:00
    expect(nextRepeatTrigger(rang, [0, 1, 2, 3, 4, 5, 6], rang + 500)).toBe(T(2026, 11, 2, 7, 0));
  });

  it('after a long downtime (missed days) goes to the next future day, not the past', () => {
    const rang = T(2026, 3, 2); // Monday; phone was off for 10 days
    const now = T(2026, 3, 12, 12, 0); // Thursday noon
    expect(nextRepeatTrigger(rang, [0, 4], now)).toBe(T(2026, 3, 13)); // Friday
  });
});
