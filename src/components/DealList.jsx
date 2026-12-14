import { useApp } from '../context';
import GameCard from './GameCard';

export default function DealList({ deals, storeNames = {} }) {
  const { watchlist, toggleWatch } = useApp();
  return (
    <ul className="grid">
      {deals.map((deal) => (
        <GameCard key={deal.dealID} deal={deal} onToggle={toggleWatch}
          storeName={storeNames[deal.storeID]}
          saved={watchlist.some((item) => item.gameID === deal.gameID)} />
      ))}
    </ul>
  );
}
