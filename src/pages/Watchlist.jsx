import { Link } from 'react-router-dom';
import DealList from '../components/DealList';
import { useApp } from '../context';

export default function Watchlist() {
  const { watchlist } = useApp();
  return (
    <>
      <h1>Watchlist</h1>
      {watchlist.length
        ? <DealList deals={watchlist} />
        : (
          <div className="status-box status-empty">
            <p role="status">Nothing saved yet.</p>
            <Link className="btn-link" to="/deals">Find a deal</Link>
          </div>
        )}
    </>
  );
}
