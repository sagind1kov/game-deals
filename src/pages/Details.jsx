import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import Status from '../components/Status';
import Tabs from '../components/Tabs';
import { useApp } from '../context';
import { useFetch } from '../hooks';
import { API, buildStoreMap, dealLink, formatPrice } from '../utils';

export default function Details() {
  const { id } = useParams();
  const formatMoney = useApp()?.formatMoney ?? formatPrice;
  const { data, loading, error, retry } = useFetch(`${API}/games?id=${encodeURIComponent(id)}`);
  const stores = useFetch(`${API}/stores`);
  const storeNames = useMemo(() => buildStoreMap(stores.data), [stores.data]);
  return (
    <Status loading={loading} error={error} onRetry={retry} empty={data && !data.info && 'Game not found.'}>
      {data?.info && (
        <article>
          <h1>{data.info.title}</h1>
          <img src={data.info.thumb} alt={`${data.info.title} cover`} />
          <Tabs initial="offers">
            <Tabs.Button id="offers">Offers</Tabs.Button>
            <Tabs.Button id="history">Lowest ever</Tabs.Button>
            <Tabs.Panel id="offers">
              <ul>
                {data.deals.map((d) => (
                  <li key={d.dealID}>
                    <a href={dealLink(d.dealID)} target="_blank" rel="noreferrer">
                      {formatMoney(d.price)} ({storeNames[d.storeID] || `store #${d.storeID}`})
                    </a>
                  </li>
                ))}
              </ul>
            </Tabs.Panel>
            <Tabs.Panel id="history">
              <p>Cheapest recorded price: {formatMoney(data.cheapestPriceEver.price)}</p>
            </Tabs.Panel>
          </Tabs>
        </article>
      )}
    </Status>
  );
}
