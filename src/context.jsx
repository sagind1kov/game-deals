import { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { useUser } from '@clerk/react';
import { useLocalStorage } from './hooks';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

const clerkEnabled = Boolean(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);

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
  const [watchlistsByOwner, setWatchlistsByOwner] = useLocalStorage('watchlistsByAccount', {});
  const [alertsByOwner, setAlertsByOwner] = useLocalStorage('alertsByAccount', {});

  const theme = themesByOwner[ownerKey] ?? 'light';
  const watchlist = useMemo(() => watchlistsByOwner[ownerKey] ?? [], [watchlistsByOwner, ownerKey]);
  const alerts = useMemo(() => alertsByOwner[ownerKey] ?? [], [alertsByOwner, ownerKey]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const setTheme = useCallback((updater) => {
    setThemesByOwner((map) => {
      const current = map[ownerKey] ?? 'light';
      const next = typeof updater === 'function' ? updater(current) : updater;
      return { ...map, [ownerKey]: next };
    });
  }, [ownerKey, setThemesByOwner]);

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
      watchlist,
      toggleWatch,
      alerts,
      setAlerts,
      ...localAuth,
    }),
    [theme, setTheme, watchlist, toggleWatch, alerts, setAlerts, localAuth],
  );
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
