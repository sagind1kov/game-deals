import { useCallback, useEffect, useRef, useState } from 'react';
import { SignInButton, useUser } from '@clerk/react';
import Field from '../components/Field';
import { useApp } from '../context';
import { useLocalStorage } from '../hooks';
import { API, dealLink, formatPrice, validateAlert } from '../utils';

const blank = { game: '', email: '', price: '' };

const getAlertKey = (alert, index) => alert.id || `${alert.game}-${alert.email}-${alert.price}-${index}`;

export default function Alert() {
  const clerkEnabled = Boolean(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);
  const app = useApp();
  if (!clerkEnabled) {
    const localUser = app?.user;
    return <AlertForm key={localUser?.id || 'guest'} accountName={localUser?.name} accountEmail={localUser?.email || ''} />;
  }
  return <ClerkAlertPage />;
}

function ClerkAlertPage() {
  const { isSignedIn } = useUser();
  if (!isSignedIn) {
    return (
      <section className="alert-page">
        <h1>Price alert</h1>
        <p>Sign in or register with Clerk to save alerts to your profile.</p>
        <SignInButton mode="modal"><button className="cta">Sign in or register</button></SignInButton>
      </section>
    );
  }
  return <ClerkAlertForm />;
}

function ClerkAlertForm() {
  const { user } = useUser();
  return <AlertForm key={user?.id || 'clerk-guest'} accountName={user?.firstName || user?.username || 'Player'} accountEmail={user?.primaryEmailAddress?.emailAddress || ''} />;
}

function AlertForm({ accountName, accountEmail = '' }) {
  const app = useApp();
  const formatMoney = app?.formatMoney ?? formatPrice;
  const [fallbackAlerts, setFallbackAlerts] = useLocalStorage('alerts', []);
  const alerts = app ? app.alerts : fallbackAlerts;
  const setAlerts = app ? app.setAlerts : setFallbackAlerts;
  const [form, setForm] = useState({ ...blank, email: accountEmail });
  const [touched, setTouched] = useState({});
  const [done, setDone] = useState(false);
  const [checks, setChecks] = useState({});
  const checkedRef = useRef(new Set());

  const errors = validateAlert(form);
  const invalid = Object.keys(errors).length > 0;

  const checkSingleAlert = useCallback(async (alert, key, signal, notifyOnHit = false) => {
    setChecks((prev) => ({ ...prev, [key]: { status: 'checking' } }));
    try {
      const params = new URLSearchParams({
        title: alert.game,
        sortBy: 'Price',
        pageSize: '5',
      });
      const res = await fetch(`${API}/deals?${params}`, { signal });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      const data = await res.json();

      if (!Array.isArray(data) || data.length === 0) {
        setChecks((prev) => ({ ...prev, [key]: { status: 'none' } }));
        return;
      }

      const best = data[0];
      const hit = Number(best.salePrice) <= Number(alert.price);
      setChecks((prev) => ({
        ...prev,
        [key]: { status: hit ? 'hit' : 'watching', deal: best },
      }));

      if (hit && notifyOnHit && 'Notification' in window && Notification.permission === 'granted') {
        new Notification(`Price drop: ${best.title}`, {
          body: `Now ${formatMoney(best.salePrice)} (target ${formatMoney(alert.price)}).`,
        });
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        setChecks((prev) => ({ ...prev, [key]: { status: 'error' } }));
      }
    }
  }, [formatMoney]);

  useEffect(() => {
    const controller = new AbortController();
    alerts.forEach((alert, index) => {
      const key = getAlertKey(alert, index);
      if (!checkedRef.current.has(key)) {
        checkedRef.current.add(key);
        checkSingleAlert(alert, key, controller.signal);
      }
    });
    return () => controller.abort();
  }, [alerts, checkSingleAlert]);

  const checkAll = () => {
    checkedRef.current.clear();
    alerts.forEach((alert, index) => {
      const key = getAlertKey(alert, index);
      checkedRef.current.add(key);
      checkSingleAlert(alert, key, undefined, true);
    });
  };

  const submit = (event) => {
    event.preventDefault();
    if (invalid) return;
    const newAlert = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      game: form.game.trim(),
      email: form.email.trim(),
      price: form.price,
    };
    setAlerts((list) => [...list, newAlert]);
    setForm({ ...blank, email: newAlert.email });
    setTouched({});
    setDone(true);

    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(`Alert saved: ${newAlert.game}`, { body: `Checking deals below ${formatMoney(newAlert.price)}.` });
    }
    checkedRef.current.add(newAlert.id);
    checkSingleAlert(newAlert, newAlert.id, undefined, true);
  };

  const deleteAlert = (indexToRemove, keyToRemove) => {
    setAlerts((list) => list.filter((_, index) => index !== indexToRemove));
    checkedRef.current.delete(keyToRemove);
    setChecks((prev) => {
      const next = { ...prev };
      delete next[keyToRemove];
      return next;
    });
  };

  const field = (name, label, type, helper) => (
    <Field name={name} label={label} type={type} step="any" helper={helper} value={form[name]}
      error={touched[name] && errors[name]}
      onChange={(event) => { setForm({ ...form, [name]: event.target.value }); setDone(false); }}
      onBlur={() => setTouched({ ...touched, [name]: true })} />
  );

  return (
    <section className="alert-page">
      <h1>Price alert</h1>
      {accountName && <p className="account-greeting">Hello, <strong>{accountName}</strong></p>}
      <div className="alert-layout">
        <div className="alert-card">
          <form onSubmit={submit} noValidate>
            {field('game', 'Game title', 'text', 'Enter at least 2 characters')}
            {field('email', 'Email', 'email', 'Saved with your alert for reference')}
            {field('price', 'Target price, USD', 'number', 'Must be greater than $0.00')}
            <button className="cta" disabled={invalid}>Save alert</button>
          </form>
          {done && <p className="alert-success" role="status">Alert saved and checked against live deals.</p>}
        </div>

        <section className="saved-alerts" aria-labelledby="saved-alerts-heading">
          <div className="saved-alerts-head">
            <h2 id="saved-alerts-heading">Saved alerts ({alerts.length})</h2>
            {alerts.length > 0 && (
              <button type="button" onClick={checkAll}>Check prices</button>
            )}
          </div>
          <p className="alert-note">Alerts check live CheapShark prices in your browser and send browser notifications when enabled.</p>

          {alerts.length === 0 ? (
            <p className="alert-empty">No alerts yet. Create one to watch for price drops.</p>
          ) : (
            <ul className="alert-list">
              {alerts.map((alert, index) => {
                const key = getAlertKey(alert, index);
                const check = checks[key];
                return (
                  <li key={key} className="alert-item">
                    <div className="alert-item-main">
                      <div className="alert-item-title">
                        <strong>{alert.game}</strong>
                        <span className="alert-target">Target: {formatMoney(alert.price)}</span>
                      </div>
                      <p className="alert-meta">{alert.email}</p>

                      {check?.status === 'checking' && (
                        <p className="alert-status">Checking live prices…</p>
                      )}
                      {check?.status === 'hit' && (
                        <p className="alert-hit">
                          <span className="off">Target met</span> {check.deal.title} is {formatMoney(check.deal.salePrice)}{' '}
                          <a href={dealLink(check.deal.dealID)} target="_blank" rel="noreferrer">Go to store</a>
                        </p>
                      )}
                      {check?.status === 'watching' && (
                        <p className="alert-status">
                          Watching — lowest right now is {formatMoney(check.deal.salePrice)} ({check.deal.title})
                        </p>
                      )}
                      {check?.status === 'none' && (
                        <p className="alert-status">Watching — no matching deals found right now.</p>
                      )}
                      {check?.status === 'error' && (
                        <p className="alert-status-error">Could not check live price right now.</p>
                      )}
                    </div>
                    <button
                      type="button"
                      className="alert-delete"
                      aria-label={`Delete alert for ${alert.game}`}
                      onClick={() => deleteAlert(index, key)}
                    >
                      Delete
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </section>
  );
}
