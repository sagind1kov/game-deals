import { useEffect, useState } from 'react';

export function useFetch(url) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({});
  const key = `${url}#${attempt}`;

  useEffect(() => {
    const controller = new AbortController();
    fetch(url, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Request failed (${res.status})`);
        return res.json();
      })
      .then((data) => setState({ key, data }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState({ key, error: error.message });
      });
    return () => controller.abort();
  }, [url, key]);

  const loading = state.key !== key;
  return {
    loading,
    data: loading ? undefined : state.data,
    error: loading ? undefined : state.error,
    retry: () => setAttempt((n) => n + 1),
  };
}

export function useLocalStorage(name, initial) {
  const [value, setValue] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(name)) ?? initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    localStorage.setItem(name, JSON.stringify(value));
  }, [name, value]);
  return [value, setValue];
}

export function useDebounce(value, delay = 500) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
