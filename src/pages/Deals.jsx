import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import DealList from '../components/DealList';
import Field from '../components/Field';
import Select from '../components/Select';
import Status from '../components/Status';
import { useDebounce, useFetch } from '../hooks';
import { API, sortDeals } from '../utils';

const sortOptions = [['savings', 'Biggest discount'], ['price', 'Lowest price'], ['title', 'Title A–Z']];
const PAGE_SIZE = 24;

export default function Deals() {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('title') ?? searchParams.get('q') ?? '');
  const [store, setStore] = useState('');
  const [sort, setSort] = useState('savings');
  const title = useDebounce(search);
  const stores = useFetch(`${API}/stores`);
  const max = searchParams.get('max');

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
    ...(max && { upperPrice: max }),
  }), [title, store, max]);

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
        <Select label="Store" value={store} onChange={setStore} options={storeOptions} />
        <Select label="Sort by" value={sort} onChange={setSort} options={sortOptions} />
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
            : <DealList deals={deals} />}

      <div ref={sentinelRef} className="infinite-sentinel" aria-hidden="true" />
      {loadingMore && <p className="loading-more" role="status">Loading more deals…</p>}
      {!hasMore && pages.length > 0 && <p className="end-of-deals">You've reached the end.</p>}
    </>
  );
}
