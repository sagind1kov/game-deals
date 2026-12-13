import { render, renderHook, act, screen } from '@testing-library/react';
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
import Layout from '../components/Layout';
import Profile from '../pages/Profile';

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
