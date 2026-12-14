import { useState } from 'react';
import { Link } from 'react-router-dom';
import Status from '../components/Status';
import { useApp } from '../context';
import { useFetch } from '../hooks';
import { API, BUDGETS, formatPrice } from '../utils';

function Price({ deal, formatMoney }) {
  return <span className="price"><span className="off">-{Math.round(deal.savings)}%</span> {formatMoney(deal.salePrice)}</span>;
}

export default function Home() {
  const app = useApp();
  const currency = app?.currency ?? 'USD';
  const formatMoney = app?.formatMoney ?? formatPrice;
  const preferredStore = app?.preferredStore ?? null;
  const setPreferredStore = app?.setPreferredStore;

  const [pickerOpen, setPickerOpen] = useState(false);
  const stores = useFetch(`${API}/stores`);
  const activeStores = (stores.data ?? []).filter((storeItem) => storeItem.isActive);

  const storeQuery = preferredStore?.id ? `&storeID=${encodeURIComponent(preferredStore.id)}` : '';
  const { data, loading, error, retry } = useFetch(`${API}/deals?pageSize=8&sortBy=Savings${storeQuery}`);
  const discounts = useFetch(`${API}/deals?pageSize=6&sortBy=Savings&upperPrice=30${storeQuery}`);
  const [top, ...weekly] = data ?? [];

  const dealsUrl = preferredStore ? `/deals?store=${encodeURIComponent(preferredStore.id)}` : '/deals';

  return (
    <div className="home-page">
      <section className="welcome-strip">
        <div><span className="megaphone">◈</span><b>Good evening</b></div>
        <div className="welcome-actions">
          <button
            type="button"
            aria-expanded={pickerOpen}
            aria-pressed={Boolean(preferredStore)}
            onClick={() => setPickerOpen((open) => !open)}
          >
            {preferredStore ? `★ Your Store: ${preferredStore.name}` : '☆ Your Store'}
          </button>
        </div>
      </section>

      {pickerOpen && (
        <section className="your-store-bar" aria-label="Choose your store">
          <label className="your-store-field">
            <span>Preferred store</span>
            <select
              aria-label="Preferred store"
              value={preferredStore?.id ?? ''}
              onChange={(event) => {
                const id = event.target.value;
                if (!id) {
                  setPreferredStore?.(null);
                  return;
                }
                const match = activeStores.find((storeItem) => storeItem.storeID === id);
                setPreferredStore?.({ id, name: match?.storeName ?? `Store #${id}` });
              }}
            >
              <option value="">All stores</option>
              {activeStores.map((storeItem) => (
                <option key={storeItem.storeID} value={storeItem.storeID}>{storeItem.storeName}</option>
              ))}
            </select>
          </label>
          {stores.loading && <span className="your-store-note">Loading stores…</span>}
          {stores.error && <button type="button" onClick={stores.retry}>Retry stores</button>}
          <Link className="btn-link" to={dealsUrl}>
            {preferredStore ? `Browse ${preferredStore.name}` : 'Browse all deals'}
          </Link>
        </section>
      )}

      <Status loading={loading} error={error} onRetry={retry} empty={data?.length === 0 && 'No deals right now.'}>
        {top && (
          <div className="showcase">
            <section className="hero" aria-labelledby="hero-title" style={{ '--hero-image': `url(${top.thumb})` }}>
              <div className="hero-copy">
                <span className="coming">{preferredStore ? `${preferredStore.name} top discount` : 'Top discount'}</span>
                <h2 id="hero-title"><Link to={`/deals/${top.gameID}`}>{top.title}</Link></h2>
                <Price deal={top} formatMoney={formatMoney} />
              </div>
              <img src={top.thumb} alt="" />
            </section>
            <section className="panel" aria-labelledby="weekly-title">
              <div className="section-heading">
                <h2 id="weekly-title">Big savings</h2>
                <span>{preferredStore ? `◉ ${preferredStore.name}` : '◉ Weekly Deals'}</span>
              </div>
              <ul className="mini">
                {weekly.slice(0, 6).map((deal) => (
                  <li key={deal.dealID}>
                    <Link className="mini-cover" to={`/deals/${deal.gameID}`}><img src={deal.thumb} alt="" /></Link>
                    <div>
                      <Link className="deal-name" to={`/deals/${deal.gameID}`}>{deal.title}</Link>
                      <Price deal={deal} formatMoney={formatMoney} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </Status>

      <section className="discount-section">
        <div className="section-heading">
          <h2>{preferredStore ? `${preferredStore.name} big discounts` : 'Games with big discounts'}</h2>
          <Link to={dealsUrl}>View all deals »</Link>
        </div>
        <Status loading={discounts.loading} error={discounts.error} onRetry={discounts.retry} empty={discounts.data?.length === 0 && 'No discounted games right now.'}>
          <div className="discount-grid">
            {(discounts.data ?? []).map((deal) => (
              <Link className="discount-card" key={deal.dealID} to={`/deals/${deal.gameID}`}>
                <img src={deal.thumb} alt="" loading="lazy" />
                <div>
                  <span className="discount-badge">-{Math.round(deal.savings)}%</span>
                  <strong>{deal.title}</strong>
                  <span><s>{formatMoney(deal.normalPrice)}</s> {formatMoney(deal.salePrice)}</span>
                </div>
              </Link>
            ))}
          </div>
        </Status>
      </section>

      <section className="budget-section">
        <div className="section-heading"><h2>Top Up by Budget</h2></div>
        <div className="budget-row">
          {BUDGETS.map((max) => (
            <Link
              key={max}
              to={preferredStore ? `/deals?max=${max}&store=${encodeURIComponent(preferredStore.id)}` : `/deals?max=${max}`}
            >
              Under {currency === 'KZT' ? formatMoney(max) : `$${max}`}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
