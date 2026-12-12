import { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { useLocalStorage } from './hooks';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

export function AppProvider({ children }) {
  const [theme, setTheme] = useLocalStorage('theme', 'light');
  const [watchlist, setWatchlist] = useLocalStorage('watchlist', []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggleWatch = useCallback((deal) => {
    setWatchlist((list) =>
      list.some((item) => item.gameID === deal.gameID)
        ? list.filter((item) => item.gameID !== deal.gameID)
        : [...list, deal]);
  }, [setWatchlist]);

  const value = useMemo(
    () => ({ theme, setTheme, watchlist, toggleWatch }),
    [theme, setTheme, watchlist, toggleWatch],
  );
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
