export type Currency = 'EUR' | 'USD';
export type Stage =
  | 'welcome'
  | 'card'
  | 'withdrawal'
  | 'processing'
  | 'cash'
  | 'advice';

export interface AtmState {
  stage: Stage;
  name: string;
  amount: number;
  currency: Currency;
}

export type AtmAction =
  | { type: 'CARD_CREATED'; name: string }
  | { type: 'CARD_INSERTED' }
  | { type: 'WITHDRAWAL_REQUESTED'; amount: number; currency: Currency }
  | { type: 'CASH_DISPENSED' }
  | { type: 'ADVICE_SHOWN' }
  | { type: 'WITHDRAW_AGAIN' }
  | { type: 'START_OVER' };

export const initialAtmState: AtmState = {
  stage: 'welcome',
  name: '',
  amount: 0,
  currency: 'EUR',
};

export const MIN_WITHDRAWAL = 5;
export const MAX_WITHDRAWAL = 1000;

export function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function isValidName(value: string): boolean {
  const name = normalizeName(value);
  return name.length >= 2 && name.length <= 50 && /[\p{L}]/u.test(name);
}

export function isValidWithdrawal(value: number): boolean {
  return (
    Number.isFinite(value) &&
    value >= MIN_WITHDRAWAL &&
    value <= MAX_WITHDRAWAL &&
    Number(value.toFixed(2)) === value
  );
}

export function formatCurrency(amount: number, currency: Currency): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function atmReducer(state: AtmState, action: AtmAction): AtmState {
  switch (action.type) {
    case 'CARD_CREATED':
      return state.stage === 'welcome' && isValidName(action.name)
        ? { ...state, stage: 'card', name: normalizeName(action.name) }
        : state;
    case 'CARD_INSERTED':
      return state.stage === 'card' ? { ...state, stage: 'withdrawal' } : state;
    case 'WITHDRAWAL_REQUESTED':
      return state.stage === 'withdrawal' &&
        isValidWithdrawal(action.amount) &&
        (action.currency === 'EUR' || action.currency === 'USD')
        ? {
            ...state,
            stage: 'processing',
            amount: action.amount,
            currency: action.currency,
          }
        : state;
    case 'CASH_DISPENSED':
      return state.stage === 'processing' ? { ...state, stage: 'cash' } : state;
    case 'ADVICE_SHOWN':
      return state.stage === 'cash' ? { ...state, stage: 'advice' } : state;
    case 'WITHDRAW_AGAIN':
      return state.stage === 'advice'
        ? { ...state, stage: 'withdrawal', amount: 0 }
        : state;
    case 'START_OVER':
      return initialAtmState;
    default:
      return state;
  }
}

const suggestions = [
  (name: string, total: string) =>
    `${name}, invest that ${total} in something unforgettable. Or at least something with fries.`,
  (_name: string, total: string) =>
    `${total} could become a responsible emergency fund. It could also become a very good dinner.`,
  (name: string, total: string) =>
    `Treat yourself, ${name}, with ${total}. Your future self has already stopped checking the bank app.`,
  (_name: string, total: string) =>
    `Buy something you absolutely don't need for ${total}. You've earned this questionable plot twist.`,
  (_name: string, total: string) =>
    `Put ${total} toward your dreams. A really excellent coffee machine also counts as a dream.`,
  (name: string, total: string) =>
    `Congratulations, ${name}: you've converted ${total} into happiness (probably).`,
  (_name: string, total: string) =>
    `Make a memory with ${total}. Receipts fade; the story about the tiny horse will not.`,
  (name: string, total: string) =>
    `Your wallet says “save it,” ${name}. Your heart says “snack run.” Split the difference with ${total}.`,
];

export function generateSpendingMessage(
  name: string,
  amount: number,
  currency: Currency,
  previousMessage?: string,
  random: () => number = Math.random,
): string {
  const total = formatCurrency(amount, currency);
  const options = suggestions
    .map((suggestion) => suggestion(name, total))
    .filter((message) => message !== previousMessage);
  const index = Math.min(Math.floor(random() * options.length), options.length - 1);
  return options[index] ?? suggestions[0](name, total);
}
