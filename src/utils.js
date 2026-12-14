export const API = 'https://www.cheapshark.com/api/1.0';
export const EXCHANGE_API = 'https://open.er-api.com/v6/latest/USD';
export const DEFAULT_KZT_RATE = 500;
export const BUDGETS = [5, 10, 20, 30];

export function formatPrice(value, currency = 'USD', kztRate = DEFAULT_KZT_RATE) {
  const amount = Number(value);
  if (currency === 'KZT') {
    return `${Math.round(amount * kztRate).toLocaleString('en-US')} ₸`;
  }
  return `$${amount.toFixed(2)}`;
}
// CheapShark already returns dealID URL-encoded
export const dealLink = (dealID) => `https://www.cheapshark.com/redirect?dealID=${dealID}`;
export const buildStoreMap = (stores) => Object.fromEntries((stores ?? []).map((store) => [store.storeID, store.storeName]));

const sorters = {
  savings: (a, b) => b.savings - a.savings,
  price: (a, b) => a.salePrice - b.salePrice,
  title: (a, b) => a.title.localeCompare(b.title),
};
export const sortDeals = (deals, key) => [...deals].sort(sorters[key]);

export const isValidEmail = (email) => /^\S+@\S+\.\S+$/.test(email);

export function validateAlert({ game, email, price }) {
  const errors = {};
  if (game.trim().length < 2) errors.game = 'Enter at least 2 characters';
  if (!isValidEmail(email)) errors.email = 'Enter a valid email';
  if (!(Number(price) > 0)) errors.price = 'Price must be above 0';
  return errors;
}

export function validateAccount({ mode = 'register', name = '', email = '', password = '' }) {
  const errors = {};
  if (mode !== 'login' && name.trim().length < 2) errors.name = 'Enter at least 2 characters';
  if (!isValidEmail(email.trim())) errors.email = 'Enter a valid email';
  if (mode !== 'profile' && password.length < 6) errors.password = 'Use at least 6 characters';
  return errors;
}
