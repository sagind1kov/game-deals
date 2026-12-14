import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { SignInButton, useUser } from '@clerk/react';
import { useApp } from '../context';
import AuthForm from './AuthForm';

const links = [['/', 'Home'], ['/deals', 'Deals'], ['/watchlist', 'Watchlist'], ['/alert', 'Price alert']];

// Clerk hooks only work inside ClerkProvider, so these render only when a key is set
function AuthControls() {
  const navigate = useNavigate();
  const { user, isSignedIn } = useUser();
  return isSignedIn
    ? <button className="profile" onClick={() => navigate('/profile')}>{user?.firstName || user?.username || 'Profile'} <span>⌄</span></button>
    : <SignInButton mode="modal"><button className="auth-button">Sign in</button></SignInButton>;
}

export default function Layout({ children }) {
  const { theme, setTheme, currency, setCurrency, kztRate, rateStatus, watchlist, user } = useApp();
  const navigate = useNavigate();
  const [authOpen, setAuthOpen] = useState(false);
  const clerkEnabled = Boolean(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);

  useEffect(() => {
    if (!authOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setAuthOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authOpen]);

  const enableNotifications = async () => {
    if (!('Notification' in window)) return;
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      new Notification('PlayMuch alerts are ready', { body: 'Browser notifications are enabled.' });
    }
  };

  return (
    <div className="store-shell">
      <a className="skip" href="#main">Skip to content</a>
      <div className="store-main">
        <header className="topbar">
          <div className="topbar-inner">
            <div className="brand"><span className="brand-mark">◆</span><b>PlayMuch</b></div>
            <nav className="topnav" aria-label="Main">
              {links.map(([to, label]) => (
                <NavLink key={to} to={to} end={to === '/'}>{label}{to === '/watchlist' && watchlist.length > 0 ? ` (${watchlist.length})` : ''}</NavLink>
              ))}
            </nav>
            <div className="top-actions">
              <select
                aria-label="Currency"
                className="currency-select"
                value={currency}
                title={currency === 'KZT' ? `1 USD = ${kztRate.toFixed(2)} KZT (${rateStatus === 'live' ? 'live' : 'estimated'})` : 'Select currency'}
                onChange={(event) => setCurrency(event.target.value)}
              >
                <option value="USD">USD ($)</option>
                <option value="KZT">KZT (₸)</option>
              </select>
              <button type="button" className="icon-button" title="Switch theme" aria-label="Switch theme" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>{theme === 'light' ? '☾' : '☀'}</button>
              <button type="button" className="icon-button notification-button" title="Enable notifications" aria-label="Enable notifications" onClick={enableNotifications}>♧</button>
              {clerkEnabled ? <AuthControls /> : (
                user
                  ? <button className="profile" onClick={() => navigate('/profile')}>{user.name} <span>⌄</span></button>
                  : <button className="profile" onClick={() => setAuthOpen(true)}>Account</button>
              )}
            </div>
          </div>
        </header>
        <main id="main">
          <div className="page-container">{children}</div>
        </main>
      </div>

      {!clerkEnabled && authOpen && !user && (
        <div className="auth-modal-backdrop" onClick={() => setAuthOpen(false)}>
          <div
            className="auth-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="auth-modal-head">
              <h2 id="auth-modal-title">PlayMuch Account</h2>
              <button type="button" className="auth-close" aria-label="Close account dialog" onClick={() => setAuthOpen(false)}>×</button>
            </div>
            <AuthForm idPrefix="modal-auth" onSuccess={() => setAuthOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
