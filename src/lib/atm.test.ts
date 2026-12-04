import { describe, expect, it } from 'vitest';
import {
  atmReducer,
  formatCurrency,
  generateSpendingMessage,
  initialAtmState,
  isValidName,
  isValidWithdrawal,
} from './atm';

describe('name validation', () => {
  it('accepts names with surrounding spaces and international letters', () => {
    expect(isValidName('  Zoë   García  ')).toBe(true);
  });

  it('rejects empty, one-character, and overlong names', () => {
    expect(isValidName(' ')).toBe(false);
    expect(isValidName('A')).toBe(false);
    expect(isValidName('a'.repeat(51))).toBe(false);
  });
});

describe('withdrawal validation', () => {
  it('accepts valid amounts from 5 to 1000 with at most two decimals', () => {
    expect(isValidWithdrawal(5)).toBe(true);
    expect(isValidWithdrawal(5.01)).toBe(true);
    expect(isValidWithdrawal(27.5)).toBe(true);
    expect(isValidWithdrawal(10.29)).toBe(true);
    expect(isValidWithdrawal(1000)).toBe(true);
  });

  it('rejects out-of-range, non-finite, and fractional-cent amounts', () => {
    expect(isValidWithdrawal(4.99)).toBe(false);
    expect(isValidWithdrawal(1000.01)).toBe(false);
    expect(isValidWithdrawal(Number.NaN)).toBe(false);
    expect(isValidWithdrawal(10.001)).toBe(false);
  });
});

describe('currency formatting and spending messages', () => {
  it('formats both supported currencies consistently', () => {
    expect(formatCurrency(24.5, 'EUR')).toBe('€24.50');
    expect(formatCurrency(24.5, 'USD')).toBe('$24.50');
  });

  it('includes the withdrawal context and avoids an immediate repeat', () => {
    const first = generateSpendingMessage('Sam', 40, 'USD', undefined, () => 0);
    const next = generateSpendingMessage('Sam', 40, 'USD', first, () => 0);

    expect(first).toContain('$40.00');
    expect(first).toContain('Sam');
    expect(next).not.toBe(first);
  });
});

describe('ATM transaction state', () => {
  it('moves through the transaction and lets the user withdraw again', () => {
    const card = atmReducer(initialAtmState, {
      type: 'CARD_CREATED',
      name: 'Jamie Rivera',
    });
    const withdrawal = atmReducer(card, { type: 'CARD_INSERTED' });
    const processing = atmReducer(withdrawal, {
      type: 'WITHDRAWAL_REQUESTED',
      amount: 75,
      currency: 'USD',
    });
    const cash = atmReducer(processing, { type: 'CASH_DISPENSED' });
    const advice = atmReducer(cash, { type: 'ADVICE_SHOWN' });
    const again = atmReducer(advice, { type: 'WITHDRAW_AGAIN' });

    expect([card.stage, withdrawal.stage, processing.stage, cash.stage, advice.stage]).toEqual([
      'card',
      'withdrawal',
      'processing',
      'cash',
      'advice',
    ]);
    expect(processing.currency).toBe('USD');
    expect(again).toMatchObject({ stage: 'withdrawal', name: 'Jamie Rivera', amount: 0 });
  });

  it('ignores invalid actions and fully resets on start over', () => {
    expect(
      atmReducer(initialAtmState, { type: 'CARD_CREATED', name: ' ' }),
    ).toBe(initialAtmState);
    expect(
      atmReducer(initialAtmState, {
        type: 'WITHDRAWAL_REQUESTED',
        amount: 15,
        currency: 'EUR',
      }),
    ).toBe(initialAtmState);
    expect(atmReducer(initialAtmState, { type: 'START_OVER' })).toEqual(initialAtmState);
  });
});
