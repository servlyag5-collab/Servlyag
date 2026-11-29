import { dayKeyOf, sameDay } from '../src/lib/bookings';
jest.mock('../src/lib/supabase', () => ({ supabase: {} }));

// Same-day booking warning (owner 2026-11-28): one calendar across all of a merchant's listings.
const now = Date.parse('2026-12-28T12:00:00Z');
const b = (id: string, starts_at: string, status: 'pending' | 'confirmed' | 'declined' | 'cancelled') => ({ id, starts_at, status });

describe('sameDay', () => {
  // Monday 4 January 2027, Antigua time (UTC-4)
  const list = [
    b('event', '2027-01-04T14:00:00Z', 'confirmed'),   // 10:00 AM Antigua
    b('waiting', '2027-01-04T20:00:00Z', 'pending'),   // 4:00 PM Antigua
    b('declined', '2027-01-04T15:00:00Z', 'declined'),
    b('cancelled', '2027-01-04T16:00:00Z', 'cancelled'),
    b('late-night', '2027-01-05T02:00:00Z', 'confirmed'), // 10:00 PM on the 4th in Antigua
    b('next-morning', '2027-01-05T05:00:00Z', 'confirmed'), // 1:00 AM on the 5th in Antigua
  ];

  it('finds confirmed and waiting bookings on the same Antigua day, in time order', () => {
    expect(sameDay(list, '2027-01-04T17:00:00Z', now).map((x) => x.id)).toEqual(['event', 'waiting', 'late-night']);
  });

  it('ignores declined and cancelled bookings', () => {
    const ids = sameDay(list, '2027-01-04T17:00:00Z', now).map((x) => x.id);
    expect(ids).not.toContain('declined');
    expect(ids).not.toContain('cancelled');
  });

  it('uses Antigua days, not UTC days', () => {
    expect(dayKeyOf('2027-01-05T02:00:00Z')).toBe(dayKeyOf('2027-01-04T14:00:00Z'));
    expect(sameDay(list, '2027-01-05T13:00:00Z', now).map((x) => x.id)).toEqual(['next-morning']);
  });

  it('ignores waiting bookings whose time has passed', () => {
    const later = Date.parse('2027-01-04T21:00:00Z');
    expect(sameDay(list, '2027-01-04T23:00:00Z', later).map((x) => x.id)).toEqual(['event', 'late-night']);
  });

  it('returns nothing on a free day', () => {
    expect(sameDay(list, '2027-01-06T14:00:00Z', now)).toEqual([]);
  });
});
