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
        : <p>Nothing saved yet. <Link to="/deals">Find a deal</Link></p>}
    </>
  );
}
