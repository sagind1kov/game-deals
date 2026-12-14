import { memo } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context';
import { dealLink, formatPrice } from '../utils';

function GameCard({ deal, saved, onToggle, storeName }) {
  const formatMoney = useApp()?.formatMoney ?? formatPrice;
  const storeLabel = storeName || deal.storeName;
  return (
    <li className="card">
      <img src={deal.thumb} alt={`${deal.title} cover`} loading="lazy" />
      <span className="sticker">-{Math.round(deal.savings)}%</span>
      <h3><Link to={`/deals/${deal.gameID}`}>{deal.title}</Link></h3>
      {storeLabel && <p className="card-store">{storeLabel}</p>}
      <p className="card-price"><s>{formatMoney(deal.normalPrice)}</s> <strong>{formatMoney(deal.salePrice)}</strong></p>
      <div className="card-actions">
        <button className="card-save" aria-pressed={saved} onClick={() => onToggle(deal)}>
          {saved ? '★ Saved' : '☆ Save'}
        </button>
        <a className="card-store-link" href={dealLink(deal.dealID)} target="_blank" rel="noreferrer">Go to store</a>
      </div>
    </li>
  );
}
export default memo(GameCard);
