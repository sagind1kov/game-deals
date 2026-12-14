import { Link } from 'react-router-dom';
import Status from '../components/Status';
import { useApp } from '../context';
import { useFetch } from '../hooks';
import { API, BUDGETS, formatPrice } from '../utils';

function Price({ deal, formatMoney }) { return <span className="price"><span className="off">-{Math.round(deal.savings)}%</span> {formatMoney(deal.salePrice)}</span>; }

export default function Home() {
  const app = useApp();
  const currency = app?.currency ?? 'USD';
  const formatMoney = app?.formatMoney ?? formatPrice;
  const { data, loading, error, retry } = useFetch(`${API}/deals?pageSize=8&sortBy=Savings`);
  const discounts = useFetch(`${API}/deals?pageSize=6&sortBy=Savings&upperPrice=30`);
  const [top, ...weekly] = data ?? [];

  return <div className="home-page">
    <section className="welcome-strip">
      <div><span className="megaphone">◈</span><b>Good evening</b></div>
      <div className="welcome-actions"><button type="button">☆ Your Store</button><button type="button">⚑ Deals</button></div>
    </section>

    <Status loading={loading} error={error} onRetry={retry} empty={data?.length === 0 && 'No deals right now.'}>
      {top && <div className="showcase">
        <section className="hero" aria-labelledby="hero-title" style={{ '--hero-image': `url(${top.thumb})` }}>
          <div className="hero-copy"><span className="coming">Top discount</span><h2 id="hero-title"><Link to={`/deals/${top.gameID}`}>{top.title}</Link></h2><Price deal={top} formatMoney={formatMoney}/></div><img src={top.thumb} alt="" />
        </section>
        <section className="panel" aria-labelledby="weekly-title">
          <div className="section-heading"><h2 id="weekly-title">Big savings</h2><span>◉ Weekly Deals</span></div>
          <ul className="mini">{weekly.slice(0,6).map((deal)=><li key={deal.dealID}><Link className="mini-cover" to={`/deals/${deal.gameID}`}><img src={deal.thumb} alt="" /></Link><div><Link className="deal-name" to={`/deals/${deal.gameID}`}>{deal.title}</Link><Price deal={deal} formatMoney={formatMoney}/></div></li>)}</ul>
        </section>
      </div>}
    </Status>

    <section className="discount-section">
      <div className="section-heading"><h2>Games with big discounts</h2><Link to="/deals">View all deals »</Link></div>
      <Status loading={discounts.loading} error={discounts.error} onRetry={discounts.retry} empty={discounts.data?.length === 0 && 'No discounted games right now.'}>
        <div className="discount-grid">
          {(discounts.data ?? []).map((deal) => (
            <Link className="discount-card" key={deal.dealID} to={`/deals/${deal.gameID}`}>
              <img src={deal.thumb} alt="" loading="lazy" />
              <div><span className="discount-badge">-{Math.round(deal.savings)}%</span><strong>{deal.title}</strong><span><s>{formatMoney(deal.normalPrice)}</s> {formatMoney(deal.salePrice)}</span></div>
            </Link>
          ))}
        </div>
      </Status>
    </section>

    <section className="budget-section"><div className="section-heading"><h2>Top Up by Budget</h2></div><div className="budget-row">{BUDGETS.map((max)=><Link key={max} to={`/deals?max=${max}`}>Under {currency === 'KZT' ? formatMoney(max) : `$${max}`}</Link>)}</div></section>
  </div>;
}
