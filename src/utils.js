export const API = 'https://www.cheapshark.com/api/1.0';
export const formatPrice = (value) => `$${Number(value).toFixed(2)}`;
// CheapShark already returns dealID URL-encoded
export const dealLink = (dealID) => `https://www.cheapshark.com/redirect?dealID=${dealID}`;

const sorters = {
  savings: (a, b) => b.savings - a.savings,
  price: (a, b) => a.salePrice - b.salePrice,
  title: (a, b) => a.title.localeCompare(b.title),
};
export const sortDeals = (deals, key) => [...deals].sort(sorters[key]);

export function validateAlert({ game, email, price }) {
  const errors = {};
  if (game.trim().length < 2) errors.game = 'Enter at least 2 characters';
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = 'Enter a valid email';
  if (!(Number(price) > 0)) errors.price = 'Price must be above 0';
  return errors;
}
