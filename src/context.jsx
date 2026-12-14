import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useUser } from '@clerk/react';
import { useLocalStorage } from './hooks';
import { DEFAULT_KZT_RATE, EXCHANGE_API, formatPrice } from './utils';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

const clerkEnabled = Boolean(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);
const RATE_TTL_MS = 12 * 60 * 60 * 1000;

export function AppProvider({ children }) {
  if (clerkEnabled) {
    return <ClerkAppProvider>{children}</ClerkAppProvider>;
  }
  return <LocalAppProvider>{children}</LocalAppProvider>;
}

function ClerkAppProvider({ children }) {
  const { user: clerkUser } = useUser();
  const ownerKey = clerkUser?.id ? `clerk:${clerkUser.id}` : 'guest';
  return <AccountScopedProvider ownerKey={ownerKey}>{children}</AccountScopedProvider>;
}

function LocalAppProvider({ children }) {
  const [accounts, setAccounts] = useLocalStorage('accounts', []);
  const [user, setUser] = useLocalStorage('account', null);
  const ownerKey = user?.id ? `user:${user.id}` : 'guest';

  const register = useCallback(({ name, email, password }) => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (accounts.some((account) => account.email === cleanEmail)) {
      return { error: 'An account with this email already exists.' };
    }
    const newAccount = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: cleanName, email: cleanEmail, password };
    setAccounts((list) => [...list, newAccount]);
    setUser({ id: newAccount.id, name: cleanName, email: cleanEmail });
    return { ok: true };
  }, [accounts, setAccounts, setUser]);

  const login = useCallback(({ email, password }) => {
    const cleanEmail = email.trim().toLowerCase();
    const match = accounts.find((account) => account.email === cleanEmail && account.password === password);
    if (!match) {
      return { error: 'Invalid email or password.' };
    }
    setUser({ id: match.id, name: match.name, email: match.email });
    return { ok: true };
  }, [accounts, setUser]);

  const updateProfile = useCallback(({ name, email }) => {
    if (!user) return { error: 'Not signed in.' };
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (accounts.some((account) => account.email === cleanEmail && account.id !== user.id)) {
      return { error: 'Another account already uses this email.' };
    }
    setAccounts((list) =>
      list.map((account) => (account.id === user.id ? { ...account, name: cleanName, email: cleanEmail } : account)));
    setUser({ ...user, name: cleanName, email: cleanEmail });
    return { ok: true };
  }, [accounts, setAccounts, setUser, user]);

  const logout = useCallback(() => setUser(null), [setUser]);

  const localAuth = useMemo(() => ({
    user,
    hasAccounts: accounts.length > 0,
    register,
    login,
    updateProfile,
    logout,
  }), [user, accounts.length, register, login, updateProfile, logout]);

  return (
    <AccountScopedProvider ownerKey={ownerKey} localAuth={localAuth}>
      {children}
    </AccountScopedProvider>
  );
}

function AccountScopedProvider({ ownerKey, localAuth = {}, children }) {
  const [themesByOwner, setThemesByOwner] = useLocalStorage('themesByAccount', {});
  const [currenciesByOwner, setCurrenciesByOwner] = useLocalStorage('currenciesByAccount', {});
  const [preferredStoresByOwner, setPreferredStoresByOwner] = useLocalStorage('preferredStoresByAccount', {});
  const [watchlistsByOwner, setWatchlistsByOwner] = useLocalStorage('watchlistsByAccount', {});
  const [alertsByOwner, setAlertsByOwner] = useLocalStorage('alertsByAccount', {});
  const [rateCache, setRateCache] = useLocalStorage('kztRateCache', null);
  const [rateStatus, setRateStatus] = useState('idle');

  const theme = themesByOwner[ownerKey] ?? 'light';
  const currency = currenciesByOwner[ownerKey] ?? 'USD';
  const preferredStore = preferredStoresByOwner[ownerKey] ?? null;
  const kztRate = rateCache?.rate > 0 ? rateCache.rate : DEFAULT_KZT_RATE;
  const watchlist = useMemo(() => watchlistsByOwner[ownerKey] ?? [], [watchlistsByOwner, ownerKey]);
  const alerts = useMemo(() => alertsByOwner[ownerKey] ?? [], [alertsByOwner, ownerKey]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (currency !== 'KZT') return undefined;
    const isFresh = rateCache?.rate > 0 && Date.now() - (rateCache.updatedAt ?? 0) < RATE_TTL_MS;
    if (isFresh) {
      setRateStatus('live');
      return undefined;
    }

    const controller = new AbortController();
    setRateStatus('loading');
    fetch(EXCHANGE_API, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Exchange rate failed (${res.status})`);
        return res.json();
      })
      .then((data) => {
        const nextRate = Number(data?.rates?.KZT);
        if (!(nextRate > 0)) throw new Error('Invalid KZT rate');
        setRateCache({ rate: nextRate, updatedAt: Date.now() });
        setRateStatus('live');
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setRateStatus('fallback');
      });

    return () => controller.abort();
  }, [currency, rateCache?.rate, rateCache?.updatedAt, setRateCache]);

  const setTheme = useCallback((updater) => {
    setThemesByOwner((map) => {
      const current = map[ownerKey] ?? 'light';
      const next = typeof updater === 'function' ? updater(current) : updater;
      return { ...map, [ownerKey]: next };
    });
  }, [ownerKey, setThemesByOwner]);

  const setCurrency = useCallback((nextCurrency) => {
    setCurrenciesByOwner((map) => ({ ...map, [ownerKey]: nextCurrency === 'KZT' ? 'KZT' : 'USD' }));
  }, [ownerKey, setCurrenciesByOwner]);

  const setPreferredStore = useCallback((store) => {
    setPreferredStoresByOwner((map) => ({
      ...map,
      [ownerKey]: store?.id ? { id: store.id, name: store.name } : null,
    }));
  }, [ownerKey, setPreferredStoresByOwner]);

  const formatMoney = useCallback(
    (value) => formatPrice(value, currency, kztRate),
    [currency, kztRate],
  );

  const toggleWatch = useCallback((deal) => {
    setWatchlistsByOwner((map) => {
      const current = map[ownerKey] ?? [];
      const next = current.some((item) => item.gameID === deal.gameID)
        ? current.filter((item) => item.gameID !== deal.gameID)
        : [...current, deal];
      return { ...map, [ownerKey]: next };
    });
  }, [ownerKey, setWatchlistsByOwner]);

  const setAlerts = useCallback((updater) => {
    setAlertsByOwner((map) => {
      const current = map[ownerKey] ?? [];
      const next = typeof updater === 'function' ? updater(current) : updater;
      return { ...map, [ownerKey]: next };
    });
  }, [ownerKey, setAlertsByOwner]);

  const value = useMemo(
    () => ({
      theme,
      setTheme,
      currency,
      setCurrency,
      preferredStore,
      setPreferredStore,
      kztRate,
      rateStatus,
      formatMoney,
      watchlist,
      toggleWatch,
      alerts,
      setAlerts,
      ...localAuth,
    }),
    [theme, setTheme, currency, setCurrency, preferredStore, setPreferredStore, kztRate, rateStatus, formatMoney, watchlist, toggleWatch, alerts, setAlerts, localAuth],
  );
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
