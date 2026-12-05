export type Currency = 'EUR' | 'RSD';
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

export function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function isValidName(value: string): boolean {
  const name = normalizeName(value);
  return name.length >= 2 && name.length <= 50 && /[\p{L}]/u.test(name);
}

export function isValidWithdrawal(value: number): boolean {
  return Number.isFinite(value) && value > 0 && Number.isInteger(value);
}

export function formatCurrency(amount: number, currency: Currency): string {
  const formattedAmount = new Intl.NumberFormat('sr-RS', {
    maximumFractionDigits: 0,
  }).format(amount);
  return `${formattedAmount} ${currency === 'EUR' ? '€' : 'дин.'}`;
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
        (action.currency === 'EUR' || action.currency === 'RSD')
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
