import { describe, expect, it } from 'vitest';
import { isStripeSubscriptionId } from './stripe';

describe('isStripeSubscriptionId', () => {
  it('accepts a sub_ prefixed id', () => {
    expect(isStripeSubscriptionId('sub_1AbCdEfGhIjKlM')).toBe(true);
  });

  it('rejects other Stripe id kinds, empty strings, null, and undefined', () => {
    expect(isStripeSubscriptionId('cus_1AbCdEfGhIjKlM')).toBe(false);
    expect(isStripeSubscriptionId('price_1AbCdEfGhIjKlM')).toBe(false);
    expect(isStripeSubscriptionId('')).toBe(false);
    expect(isStripeSubscriptionId(null)).toBe(false);
    expect(isStripeSubscriptionId(undefined)).toBe(false);
  });
});
