import { describe, expect, it } from 'vitest';
import {
  atmReducer,
  formatCurrency,
  initialAtmState,
  isValidName,
  isValidWithdrawal,
} from './atm';
import { generateSpendingMessage, spendingMessageTiers } from './spendingMessages';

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
  it('accepts any positive whole amount without an upper limit', () => {
    expect(isValidWithdrawal(1)).toBe(true);
    expect(isValidWithdrawal(27)).toBe(true);
    expect(isValidWithdrawal(2500)).toBe(true);
  });

  it('rejects non-positive, non-finite, and fractional amounts', () => {
    expect(isValidWithdrawal(0)).toBe(false);
    expect(isValidWithdrawal(-1)).toBe(false);
    expect(isValidWithdrawal(Number.NaN)).toBe(false);
    expect(isValidWithdrawal(10.5)).toBe(false);
  });
});

describe('currency formatting and spending messages', () => {
  it('formats both supported currencies consistently', () => {
    expect(formatCurrency(24, 'EUR')).toBe('24 €');
    expect(formatCurrency(24, 'RSD')).toBe('24 дин.');
    expect(formatCurrency(1000, 'RSD')).toBe('1.000 дин.');
  });

  it('avoids recently used templates even when the name, amount, or currency changes', () => {
    const first = generateSpendingMessage('Sam', 40, 'RSD', [], () => 0);
    const second = generateSpendingMessage('Sam', 50, 'EUR', [first.id], () => 0);
    const next = generateSpendingMessage('Zoë', 60, 'RSD', [first.id, second.id], () => 0);

    expect(next.text).toContain('60 дин.');
    expect(next.text).toContain('Zoë');
    expect([first.id, second.id]).not.toContain(next.id);
  });

  it.each([
    [1, 'small-treats'],
    [10, 'small-treats'],
    [11, 'dinner-plans'],
    [100, 'dinner-plans'],
    [101, 'shopping-spree'],
    [1000, 'shopping-spree'],
    [1001, 'luxury-mode'],
    [10000, 'luxury-mode'],
    [10001, 'island-dreams'],
    [50000, 'island-dreams'],
  ])('selects the appropriate category for an amount of %i', (amount, category) => {
    const message = generateSpendingMessage('Sam', amount, 'EUR');
    expect(message.id).toMatch(new RegExp(`^${category}:`));
  });

  it('renders at least 100 distinct personalized messages without leftover placeholders', () => {
    const rendered = spendingMessageTiers.flatMap((tier, tierIndex) => {
      const amount = tierIndex === 0 ? 1 : spendingMessageTiers[tierIndex - 1].maxAmount + 1;
      return tier.templates.map((_, index) => {
        const message = generateSpendingMessage(
          'Sam',
          amount,
          'EUR',
          [],
          () => (index + 0.5) / tier.templates.length,
        );
        expect(message.text).toContain('Sam');
        expect(message.text).toContain(formatCurrency(amount, 'EUR'));
        expect(message.text).not.toMatch(/\{name\}|\{total\}/);
        return message.text;
      });
    });
    expect(new Set(rendered).size).toBeGreaterThanOrEqual(100);
  });

  it('recycles the least recently shown template if the whole category has been seen', () => {
    const ids = spendingMessageTiers[0].templates.map((_, index) => `small-treats:${index}`);
    const history = [...ids.slice(4), ...ids.slice(0, 4)];
    expect(generateSpendingMessage('Sam', 5, 'RSD', history).id).toBe(history[0]);
  });

  it.each([0, -1, 1.5, Infinity, NaN])('rejects invalid advice amounts (%s)', (amount) => {
    expect(() => generateSpendingMessage('Sam', amount, 'EUR')).toThrow(RangeError);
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
      currency: 'RSD',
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
    expect(processing.currency).toBe('RSD');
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
