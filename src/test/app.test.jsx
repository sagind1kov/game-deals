import { render, renderHook, act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi, test, expect, beforeEach } from 'vitest';
import { AppProvider } from '../context';
import { useLocalStorage } from '../hooks';
import { formatPrice, sortDeals } from '../utils';
import GameCard from '../components/GameCard';
import Status from '../components/Status';
import Tabs from '../components/Tabs';
import Alert from '../pages/Alert';
import Deals from '../pages/Deals';
import DealList from '../components/DealList';
import Home from '../pages/Home';
import Layout from '../components/Layout';
import Profile from '../pages/Profile';
import Watchlist from '../pages/Watchlist';

const deals = [
  { dealID: '1', gameID: '1', title: 'Alpha', salePrice: '9', normalPrice: '10', savings: '10', thumb: 'a.jpg' },
  { dealID: '2', gameID: '2', title: 'Beta', salePrice: '2', normalPrice: '3', savings: '5', thumb: 'b.jpg' },
];
beforeEach(() => localStorage.clear());

test('formatPrice shows two decimals', () => {
  expect(formatPrice('5')).toBe('$5.00');
});
test('sortDeals orders by price without mutating', () => {
  expect(sortDeals(deals, 'price')[0].title).toBe('Beta');
  expect(deals[0].title).toBe('Alpha');
});
test('useLocalStorage persists the value', () => {
  const { result } = renderHook(() => useLocalStorage('k', 0));
  act(() => result.current[1](5));
  expect(localStorage.getItem('k')).toBe('5');
});
test('GameCard shows title and discount', () => {
  render(<MemoryRouter><GameCard deal={deals[0]} onToggle={() => {}} /></MemoryRouter>);
  expect(screen.getByRole('link', { name: 'Alpha' })).toBeInTheDocument();
  expect(screen.getByText('-10%')).toBeInTheDocument();
});
test('Status shows an error with retry', () => {
  render(<Status error="boom" />);
  expect(screen.getByRole('alert')).toHaveTextContent('boom');
  expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
});
test('Tabs shows the initial panel only', () => {
  render(<Tabs initial="a"><Tabs.Panel id="a">first</Tabs.Panel><Tabs.Panel id="b">second</Tabs.Panel></Tabs>);
  expect(screen.getByText('first')).toBeInTheDocument();
  expect(screen.queryByText('second')).not.toBeInTheDocument();
});
test('typing valid data enables the alert form', async () => {
  const user = userEvent.setup();
  render(<Alert />);
  const button = screen.getByRole('button', { name: 'Save alert' });
  expect(button).toBeDisabled();
  await user.type(screen.getByLabelText('Game title'), 'Hades');
  await user.type(screen.getByLabelText('Email'), 'a@b.kz');
  await user.type(screen.getByLabelText('Target price, USD'), '5');
  expect(button).toBeEnabled();
});
test('choosing a sort option reorders deals', async () => {
  vi.stubGlobal('fetch', vi.fn((url) => Promise.resolve({
    ok: true, json: () => Promise.resolve(url.includes('/stores') ? [] : deals),
  })));
  render(<MemoryRouter><AppProvider><Deals /></AppProvider></MemoryRouter>);
  await screen.findByText('Alpha');
  await userEvent.selectOptions(screen.getByLabelText('Sort by'), 'price');
  expect(screen.getAllByRole('heading', { level: 3 })[0]).toHaveTextContent('Beta');
  vi.unstubAllGlobals();
});
test('Account button opens modal and registers a local account', async () => {
  const user = userEvent.setup();
  const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
  render(<MemoryRouter><AppProvider><Layout><div>Body</div></Layout></AppProvider></MemoryRouter>);

  await user.click(screen.getByText('Account'));
  expect(alertSpy).not.toHaveBeenCalled();
  expect(screen.getByRole('dialog', { name: 'PlayMuch Account' })).toBeInTheDocument();

  await user.type(screen.getByLabelText('Name'), 'Alex');
  await user.type(screen.getByLabelText('Email'), 'alex@example.com');
  await user.type(screen.getByLabelText('Password'), 'secret12');
  await user.click(screen.getByRole('button', { name: 'Create account' }));

  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Alex/ })).toBeInTheDocument();
  alertSpy.mockRestore();
});
test('Profile allows signing out, rejecting wrong password, and signing back in', async () => {
  const user = userEvent.setup();
  localStorage.setItem('accounts', JSON.stringify([{ id: '1', name: 'Alex', email: 'alex@example.com', password: 'secret12' }]));
  localStorage.setItem('account', JSON.stringify({ id: '1', name: 'Alex', email: 'alex@example.com' }));

  render(<MemoryRouter><AppProvider><Profile /></AppProvider></MemoryRouter>);
  expect(screen.getByRole('heading', { name: 'My profile' })).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Sign out' }));
  expect(screen.getByRole('heading', { name: 'Sign in to your profile' })).toBeInTheDocument();

  await user.type(screen.getByLabelText('Email'), 'alex@example.com');
  await user.type(screen.getByLabelText('Password'), 'wrongpass');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password.');

  await user.clear(screen.getByLabelText('Password'));
  await user.type(screen.getByLabelText('Password'), 'secret12');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(screen.getByRole('heading', { name: 'My profile' })).toBeInTheDocument();
});
test('Alert saves, checks live price, and deletes an alert', async () => {
  const user = userEvent.setup();
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({
    ok: true,
    json: () => Promise.resolve([{ dealID: 'd1', gameID: 'g1', title: 'Hades', salePrice: '4.99' }]),
  })));

  render(<Alert />);
  await user.type(screen.getByLabelText('Game title'), 'Hades');
  await user.type(screen.getByLabelText('Email'), 'a@b.kz');
  await user.type(screen.getByLabelText('Target price, USD'), '5');
  await user.click(screen.getByRole('button', { name: 'Save alert' }));

  expect(screen.getByRole('heading', { name: 'Saved alerts (1)' })).toBeInTheDocument();
  expect(await screen.findByText('Target met')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Go to store' })).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Delete alert for Hades' }));
  expect(screen.getByRole('heading', { name: 'Saved alerts (0)' })).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem('alerts'))).toEqual([]);
  vi.unstubAllGlobals();
});
test('watchlist and alerts stay isolated per account across sign-out and account switch', async () => {
  const user = userEvent.setup();
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve([]) })));
  localStorage.setItem('accounts', JSON.stringify([
    { id: 'u1', name: 'Alex', email: 'alex@example.com', password: 'password1' },
    { id: 'u2', name: 'Sam', email: 'sam@example.com', password: 'password2' },
  ]));
  localStorage.setItem('account', JSON.stringify({ id: 'u1', name: 'Alex', email: 'alex@example.com' }));

  render(
    <MemoryRouter>
      <AppProvider>
        <DealList deals={[deals[0]]} />
        <Watchlist />
        <Alert />
        <Profile />
      </AppProvider>
    </MemoryRouter>,
  );

  // Add a deal to watchlist and an alert as Alex
  await user.click(screen.getByRole('button', { name: '☆ Save' }));
  expect(screen.getByText('1', { selector: '.profile-stat strong' })).toBeInTheDocument();

  await user.type(screen.getByLabelText('Game title'), 'Hades');
  await user.type(screen.getByLabelText('Target price, USD'), '5');
  await user.click(screen.getByRole('button', { name: 'Save alert' }));
  expect(screen.getByRole('heading', { name: 'Saved alerts (1)' })).toBeInTheDocument();

  // Sign out -> guest sees 0 saved games and 0 alerts
  await user.click(screen.getByRole('button', { name: 'Sign out' }));
  expect(screen.getByText('Nothing saved yet.')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Saved alerts (0)' })).toBeInTheDocument();

  // Sign in as Sam -> Sam sees 0 saved games and 0 alerts
  const profileSection = screen.getByRole('heading', { name: 'Sign in to your profile' }).closest('section');
  await user.type(within(profileSection).getByLabelText('Email'), 'sam@example.com');
  await user.type(within(profileSection).getByLabelText('Password'), 'password2');
  await user.click(within(profileSection).getByRole('button', { name: 'Sign in' }));
  expect(screen.getByText('Nothing saved yet.')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Saved alerts (0)' })).toBeInTheDocument();

  // Switch back to Alex -> Alex's watchlist and alert are restored
  await user.click(screen.getByRole('button', { name: 'Sign out' }));
  const profileSectionAgain = screen.getByRole('heading', { name: 'Sign in to your profile' }).closest('section');
  await user.type(within(profileSectionAgain).getByLabelText('Email'), 'alex@example.com');
  await user.type(within(profileSectionAgain).getByLabelText('Password'), 'password1');
  await user.click(within(profileSectionAgain).getByRole('button', { name: 'Sign in' }));
  expect(screen.queryByText('Nothing saved yet.')).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Saved alerts (1)' })).toBeInTheDocument();
  expect(screen.getByText('Hades')).toBeInTheDocument();
  vi.unstubAllGlobals();
});
test('Deals page shows active price filter, accepts custom max price, and clears filter', async () => {
  const user = userEvent.setup();
  const fetchMock = vi.fn((url) => Promise.resolve({
    ok: true,
    json: () => Promise.resolve(url.includes('/stores') ? [] : deals),
  }));
  vi.stubGlobal('fetch', fetchMock);

  render(
    <MemoryRouter initialEntries={['/deals?max=5']}>
      <AppProvider>
        <Deals />
      </AppProvider>
    </MemoryRouter>,
  );

  await screen.findByText('Alpha');
  expect(screen.getByText('Active filter: Under $5')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Under $5' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByLabelText('Max price, USD')).toHaveValue(5);
  expect(fetchMock.mock.calls.some(([url]) => url.includes('upperPrice=5'))).toBe(true);

  const maxInput = screen.getByLabelText('Max price, USD');
  await user.clear(maxInput);
  await user.type(maxInput, '3');
  expect(await screen.findByText('Active filter: Under $3')).toBeInTheDocument();
  expect(fetchMock.mock.calls.some(([url]) => url.includes('upperPrice=3'))).toBe(true);

  await user.click(screen.getByRole('button', { name: 'All prices' }));
  expect(screen.getByText('No price filter')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'All prices' })).toHaveAttribute('aria-pressed', 'true');
  expect(maxInput).toHaveValue(null);
  vi.unstubAllGlobals();
});
test('Deals page shows the store name on each deal card', async () => {
  vi.stubGlobal('fetch', vi.fn((url) => Promise.resolve({
    ok: true,
    json: () => Promise.resolve(
      url.includes('/stores')
        ? [{ storeID: '1', storeName: 'Steam', isActive: 1 }]
        : [{ ...deals[0], storeID: '1' }],
    ),
  })));

  render(<MemoryRouter><AppProvider><Deals /></AppProvider></MemoryRouter>);
  expect(await screen.findByText('Steam', { selector: '.card-store' })).toBeInTheDocument();
  vi.unstubAllGlobals();
});
test('Currency switcher in header fetches live KZT rate and converts deal prices', async () => {
  const user = userEvent.setup();
  vi.stubGlobal('fetch', vi.fn((url) => Promise.resolve({
    ok: true,
    json: () => Promise.resolve(
      url.includes('open.er-api.com')
        ? { rates: { KZT: 500 } }
        : url.includes('/stores')
          ? []
          : [deals[0]],
    ),
  })));

  render(
    <MemoryRouter>
      <AppProvider>
        <Layout>
          <Deals />
        </Layout>
      </AppProvider>
    </MemoryRouter>,
  );

  expect(await screen.findByText('$9.00')).toBeInTheDocument();
  await user.selectOptions(screen.getByLabelText('Currency'), 'KZT');
  expect(await screen.findByText('4,500 ₸')).toBeInTheDocument();
  expect(screen.getByText('5,000 ₸')).toBeInTheDocument();
  vi.unstubAllGlobals();
});
test('Home removes Deals button and lets Your Store pick and filter by preferred store', async () => {
  const user = userEvent.setup();
  const fetchMock = vi.fn((url) => Promise.resolve({
    ok: true,
    json: () => Promise.resolve(
      url.includes('/stores')
        ? [{ storeID: '1', storeName: 'Steam', isActive: 1 }]
        : deals,
    ),
  }));
  vi.stubGlobal('fetch', fetchMock);

  render(
    <MemoryRouter>
      <AppProvider>
        <Home />
      </AppProvider>
    </MemoryRouter>,
  );

  await screen.findAllByText('Alpha');
  expect(screen.queryByRole('button', { name: /Deals/i })).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: '☆ Your Store' }));
  await user.selectOptions(screen.getByLabelText('Preferred store'), '1');

  expect(screen.getByRole('button', { name: '★ Your Store: Steam' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Browse Steam' })).toHaveAttribute('href', '/deals?store=1');
  expect(fetchMock.mock.calls.some(([url]) => url.includes('storeID=1'))).toBe(true);
  vi.unstubAllGlobals();
});
