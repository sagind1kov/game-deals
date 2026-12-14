import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import DealList from '../components/DealList';
import Field from '../components/Field';
import Select from '../components/Select';
import { useApp } from '../context';
import { useDebounce, useFetch } from '../hooks';
import { API, BUDGETS, buildStoreMap, formatPrice, sortDeals } from '../utils';

const sortOptions = [['savings', 'Biggest discount'], ['price', 'Lowest price'], ['title', 'Title A–Z']];
const PAGE_SIZE = 24;

export default function Deals() {
  const app = useApp();
  const currency = app?.currency ?? 'USD';
  const kztRate = app?.kztRate ?? 500;
  const formatMoney = app?.formatMoney ?? formatPrice;
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('title') ?? searchParams.get('q') ?? '');
  const store = searchParams.get('store') ?? '';
  const [sort, setSort] = useState('savings');
  const maxParam = searchParams.get('max') ?? '';

  const toDisplayMax = useCallback((usdValue) => {
    if (usdValue === '') return '';
    if (currency === 'KZT') return String(Math.round(Number(usdValue) * kztRate));
    return usdValue;
  }, [currency, kztRate]);

  const [maxInput, setMaxInput] = useState(() => toDisplayMax(maxParam));
  const pendingMaxRef = useRef(false);
  const title = useDebounce(search);
  const debouncedMax = useDebounce(maxInput, 350);
  const stores = useFetch(`${API}/stores`);

  const setMaxFilter = useCallback((value) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value === '') next.delete('max');
      else next.set('max', value);
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  const setStoreFilter = useCallback((value) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value === '') next.delete('store');
      else next.set('store', value);
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  useEffect(() => {
    if (pendingMaxRef.current) return;
    setMaxInput(toDisplayMax(maxParam));
  }, [maxParam, toDisplayMax]);

  useEffect(() => {
    if (!pendingMaxRef.current) return;
    pendingMaxRef.current = false;
    const trimmed = debouncedMax.trim();
    if (trimmed === '') {
      setMaxFilter('');
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      const usdValue = currency === 'KZT'
        ? String(Number((parsed / kztRate).toFixed(4)))
        : trimmed;
      setMaxFilter(usdValue);
    }
  }, [debouncedMax, currency, kztRate, setMaxFilter]);

  const chooseBudget = (usdValue) => {
    pendingMaxRef.current = false;
    setMaxInput(toDisplayMax(usdValue));
    setMaxFilter(usdValue);
  };

  const [pages, setPages] = useState([]);
  const [page, setPage] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const sentinelRef = useRef(null);

  const baseParams = useMemo(() => new URLSearchParams({
    pageSize: PAGE_SIZE,
    title,
    ...(store && { storeID: store }),
    ...(maxParam !== '' && { upperPrice: maxParam }),
  }), [title, store, maxParam]);

  useEffect(() => {
    setPages([]);
    setPage(0);
    setInitialLoading(true);
    setLoadError(null);
    setHasMore(true);
  }, [baseParams]);

  useEffect(() => {
    if (!hasMore) return;

    const controller = new AbortController();
    const firstLoad = page === 0;
    if (firstLoad) setInitialLoading(true);
    else setLoadingMore(true);

    const params = new URLSearchParams(baseParams);
    params.set('pageNumber', page);

    fetch(`${API}/deals?${params}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Request failed (${response.status})`);
        return response.json();
      })
      .then((data) => {
        setPages((current) => {
          const combined = [...current, ...data];
          const unique = Array.from(new Map(combined.map((deal) => [deal.dealID, deal])).values());
          return unique;
        });
        setHasMore(data.length === PAGE_SIZE);
        setLoadError(null);
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setInitialLoading(false);
          setLoadingMore(false);
        }
      });

    return () => controller.abort();
  }, [page, baseParams, hasMore]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !initialLoading && !loadingMore && !loadError && hasMore) {
        setPage((current) => current + 1);
      }
    }, { rootMargin: '300px' });

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [initialLoading, loadingMore, loadError, hasMore]);

  const deals = useMemo(() => sortDeals(pages, sort), [pages, sort]);
  const storeNames = useMemo(() => buildStoreMap(stores.data), [stores.data]);
  const storeOptions = [['', 'All stores'],
    ...(stores.data ?? []).filter((storeItem) => storeItem.isActive).map((storeItem) => [storeItem.storeID, storeItem.storeName])];

  const retry = () => {
    setPages([]);
    setLoadError(null);
    setInitialLoading(true);
    setHasMore(true);
    setPage(0);
  };

  return (
    <>
      <h1>Deals</h1>
      <div className="filters">
        <Field label="Search by title" name="search" type="search" value={search}
          onChange={(event) => setSearch(event.target.value)} />
        <Select label="Store" value={store} onChange={setStoreFilter} options={storeOptions} />
        <Field label={`Max price, ${currency}`} name="maxPrice" type="number" min="0" step="any" placeholder="Any price"
          value={maxInput}
          onChange={(event) => {
            pendingMaxRef.current = true;
            setMaxInput(event.target.value);
          }} />
        <Select label="Sort by" value={sort} onChange={setSort} options={sortOptions} />
      </div>
      <div className="budget-filter" role="group" aria-label="Price filter">
        <button type="button" aria-pressed={maxParam === ''} onClick={() => chooseBudget('')}>
          All prices
        </button>
        {BUDGETS.map((budget) => (
          <button
            key={budget}
            type="button"
            aria-pressed={maxParam === String(budget)}
            onClick={() => chooseBudget(String(budget))}
          >
            Under {currency === 'KZT' ? formatMoney(budget) : `$${budget}`}
          </button>
        ))}
        <span className="active-budget" role="status">
          {maxParam !== '' ? `Active filter: Under ${currency === 'KZT' ? formatMoney(maxParam) : `$${maxParam}`}` : 'No price filter'}
        </span>
      </div>
      {stores.error && <p role="alert">Store list is unavailable. <button onClick={stores.retry}>Retry</button></p>}

      {initialLoading && pages.length === 0
        ? (
          <div className="status-box status-loading">
            <div className="status-pulse" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <p role="status">Loading deals…</p>
          </div>
        )
        : loadError
          ? <div className="status-box status-error" role="alert"><p>Could not load deals: {loadError}</p><button className="cta" onClick={retry}>Try again</button></div>
          : deals.length === 0
            ? <div className="status-box status-empty"><p role="status">No deals match. Change the search or store.</p></div>
            : <DealList deals={deals} storeNames={storeNames} />}

      <div ref={sentinelRef} className="infinite-sentinel" aria-hidden="true" />
      {loadingMore && <p className="loading-more" role="status">Loading more deals…</p>}
      {!hasMore && pages.length > 0 && <p className="end-of-deals">You&apos;ve reached the end.</p>}
    </>
  );
}
