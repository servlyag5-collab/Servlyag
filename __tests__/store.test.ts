import { currentState, storeOf, userIdOf } from '../supabase/functions/_shared/store';

const NOW = new Date('2027-01-10T12:00:00Z');
const later = '2027-02-10T12:00:00Z';
const earlier = '2027-01-01T12:00:00Z';
const ID = '5f0c8a4e-1b2c-4d3e-8f90-123456789abc';

describe('store subscriptions (v48)', () => {
  test('stores', () => {
    expect(storeOf('APP_STORE')).toBe('apple');
    expect(storeOf('play_store')).toBe('google');
    expect(storeOf('stripe')).toBeNull();
  });

  test('finds the Servly account id', () => {
    expect(userIdOf({ app_user_id: '$RCAnonymousID:abc', aliases: [ID] })).toBe(ID);
    expect(userIdOf({ app_user_id: 'someone' })).toBeNull();
  });

  test('active, cancelled, expired, refunded', () => {
    expect(currentState({ servly_growth_monthly: { store: 'app_store', expires_date: later } }, NOW))
      .toMatchObject({ product: 'servly_growth_monthly', store: 'apple', status: 'active', willRenew: true });
    expect(currentState({ servly_growth_monthly: { store: 'app_store', expires_date: later, unsubscribe_detected_at: earlier } }, NOW))
      .toMatchObject({ status: 'cancelled', willRenew: false, expires: new Date(later).toISOString() });
    expect(currentState({ servly_starter_monthly: { store: 'play_store', expires_date: earlier } }, NOW)?.status).toBe('expired');
    expect(currentState({ servly_starter_monthly: { store: 'play_store', expires_date: later, refunded_at: earlier } }, NOW)?.status).toBe('refunded');
  });

  test('failed payment keeps the plan during the grace period', () => {
    const s = currentState({ servly_business_monthly: { store: 'app_store', expires_date: earlier,
      billing_issues_detected_at: earlier, grace_period_expires_date: '2027-01-13T12:00:00Z' } }, NOW);
    expect(s).toMatchObject({ status: 'billing_issue', expires: '2027-01-13T12:00:00.000Z' });
  });

  test('picks the Servly plan that ends last and ignores other products', () => {
    const s = currentState({
      servly_starter_monthly: { store: 'app_store', expires_date: earlier },
      servly_growth_bookings_monthly: { store: 'app_store', expires_date: later },
      something_else: { store: 'app_store', expires_date: '2030-01-01T00:00:00Z' },
    }, NOW);
    expect(s?.product).toBe('servly_growth_bookings_monthly');
    expect(currentState({}, NOW)).toBeNull();
  });
});
