import { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { useLocalStorage } from './hooks';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

export function AppProvider({ children }) {
  const [theme, setTheme] = useLocalStorage('theme', 'light');
  const [watchlist, setWatchlist] = useLocalStorage('watchlist', []);
  const [accounts, setAccounts] = useLocalStorage('accounts', []);
  const [user, setUser] = useLocalStorage('account', null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggleWatch = useCallback((deal) => {
    setWatchlist((list) =>
      list.some((item) => item.gameID === deal.gameID)
        ? list.filter((item) => item.gameID !== deal.gameID)
        : [...list, deal]);
  }, [setWatchlist]);

  const register = useCallback(({ name, email, password }) => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (accounts.some((account) => account.email === cleanEmail)) {
      return { error: 'An account with this email already exists.' };
    }
    const newAccount = { id: String(Date.now()), name: cleanName, email: cleanEmail, password };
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

  const value = useMemo(
    () => ({
      theme,
      setTheme,
      watchlist,
      toggleWatch,
      user,
      hasAccounts: accounts.length > 0,
      register,
      login,
      updateProfile,
      logout,
    }),
    [theme, setTheme, watchlist, toggleWatch, user, accounts.length, register, login, updateProfile, logout],
  );
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
