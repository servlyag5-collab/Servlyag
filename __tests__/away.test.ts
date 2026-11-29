jest.mock('../src/lib/supabase', () => ({ supabase: {} }));
import { antiguaToday, awayLine, backLabel, isAway } from '../src/lib/away';

// 29 Nov 2026, 10:00 PM in Antigua = 30 Nov 02:00 UTC (Antigua is UTC-4): "today" must still be the 29th.
const now = new Date('2026-11-30T02:00:00Z');

describe('away (v42)', () => {
  it('uses the Antigua date for today', () => {
    expect(antiguaToday(now)).toBe('2026-11-29');
  });
  it('is away when switched on with no date', () => {
    expect(isAway({ away: true }, now)).toBe(true);
    expect(isAway({ away: false, away_back: '2026-12-05' }, now)).toBe(false);
  });
  it('switches itself off on the back-on day', () => {
    expect(isAway({ away: true, away_back: '2026-11-30' }, now)).toBe(true);
    expect(isAway({ away: true, away_back: '2026-11-29' }, now)).toBe(false);
  });
  it('writes the back-on date for customers', () => {
    expect(backLabel('2026-12-07', now)).toBe('Monday 7 December');
    expect(backLabel('2027-01-05', now)).toBe('Tuesday 5 January 2027');
    expect(awayLine({ away: true, away_back: '2026-12-07' }, now)).toBe('Away · back on Monday 7 December');
    expect(awayLine({ away: true }, now)).toBe('Away');
  });
});
