import { useApp } from '../context';
import GameCard from './GameCard';

export default function DealList({ deals }) {
  const { watchlist, toggleWatch } = useApp();
  return (
    <ul className="grid">
      {deals.map((deal) => (
        <GameCard key={deal.dealID} deal={deal} onToggle={toggleWatch}
          saved={watchlist.some((item) => item.gameID === deal.gameID)} />
      ))}
    </ul>
  );
}
