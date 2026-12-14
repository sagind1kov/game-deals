import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import DealList from '../components/DealList';
import { useApp } from '../context';
import { useFetch } from '../hooks';
import { API, buildStoreMap } from '../utils';

export default function Watchlist() {
  const { watchlist } = useApp();
  const stores = useFetch(`${API}/stores`);
  const storeNames = useMemo(() => buildStoreMap(stores.data), [stores.data]);
  return (
    <>
      <h1>Watchlist</h1>
      {watchlist.length
        ? <DealList deals={watchlist} storeNames={storeNames} />
        : (
          <div className="status-box status-empty">
            <p role="status">Nothing saved yet.</p>
            <Link className="btn-link" to="/deals">Find a deal</Link>
          </div>
        )}
    </>
  );
}
