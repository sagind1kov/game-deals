import { useState } from 'react';
import { SignInButton, useUser } from '@clerk/react';
import Field from '../components/Field';
import { useApp } from '../context';
import { useLocalStorage } from '../hooks';
import { validateAlert } from '../utils';

const blank = { game: '', email: '', price: '' };

export default function Alert() {
  const clerkEnabled = Boolean(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);
  const app = useApp();
  if (!clerkEnabled) {
    const localUser = app?.user;
    return <AlertForm key={localUser?.email || 'guest'} accountName={localUser?.name} accountEmail={localUser?.email || ''} />;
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
  return <AlertForm accountName={user?.firstName || user?.username || 'Player'} accountEmail={user?.primaryEmailAddress?.emailAddress || ''} />;
}

function AlertForm({ accountName, accountEmail = '' }) {
  const [form, setForm] = useState({ ...blank, email: accountEmail });
  const [touched, setTouched] = useState({});
  const [done, setDone] = useState(false);
  const [, setAlerts] = useLocalStorage('alerts', []);
  const errors = validateAlert(form);
  const invalid = Object.keys(errors).length > 0;

  const submit = (event) => {
    event.preventDefault();
    if (invalid) return;
    setAlerts((list) => [...list, form]);
    setDone(true);
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(`Alert saved: ${form.game}`, { body: `We will notify you below $${form.price}.` });
    }
  };

  const field = (name, label, type) => (
    <Field name={name} label={label} type={type} step="any" value={form[name]}
      error={touched[name] && errors[name]}
      onChange={(event) => { setForm({ ...form, [name]: event.target.value }); setDone(false); }}
      onBlur={() => setTouched({ ...touched, [name]: true })} />
  );

  return (
    <section className="alert-page">
      <h1>Price alert</h1>
      {accountName && <p className="account-greeting">Hello, <strong>{accountName}</strong></p>}
      <form onSubmit={submit} noValidate>
        {field('game', 'Game title', 'text')}
        {field('email', 'Email', 'email')}
        {field('price', 'Target price, USD', 'number')}
        <button className="cta" disabled={invalid}>Save alert</button>
      </form>
      {done && <p className="alert-success" role="status">Alert saved successfully.</p>}
    </section>
  );
}
