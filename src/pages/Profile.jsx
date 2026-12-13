import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { SignInButton, UserProfile, useUser } from '@clerk/react';
import AuthForm from '../components/AuthForm';
import Field from '../components/Field';
import { useApp } from '../context';
import { useLocalStorage } from '../hooks';
import { validateAccount } from '../utils';

export default function Profile() {
  const clerkEnabled = Boolean(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);

  return (
    <section className="profile-page">
      {clerkEnabled ? <ClerkProfile /> : <LocalProfile />}
    </section>
  );
}

function LocalProfile() {
  const { user, watchlist, updateProfile, logout } = useApp();
  const [alerts] = useLocalStorage('alerts', []);
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '' });
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setForm({ name: user?.name || '', email: user?.email || '' });
    setTouched({});
    setStatus('');
    setError('');
  }, [user?.id, user?.name, user?.email]);

  if (!user) {
    return (
      <>
        <h1>Sign in to your profile</h1>
        <p className="account-greeting">Create an account or sign in to save your profile and pre-fill price alerts.</p>
        <AuthForm idPrefix="profile-auth" />
      </>
    );
  }

  const errors = validateAccount({ mode: 'profile', ...form });
  const invalid = Object.keys(errors).length > 0;

  const save = (event) => {
    event.preventDefault();
    setTouched({ name: true, email: true });
    if (invalid) return;
    const result = updateProfile(form);
    if (result?.error) {
      setError(result.error);
      setStatus('');
      return;
    }
    setError('');
    setStatus('Profile updated.');
  };

  return (
    <>
      <div className="profile-header">
        <div>
          <h1>My profile</h1>
          <p className="account-greeting">Signed in as <strong>{user.name}</strong> ({user.email})</p>
        </div>
        <button type="button" className="profile-signout" onClick={logout}>Sign out</button>
      </div>

      <div className="profile-stats">
        <Link className="profile-stat" to="/watchlist">
          <strong>{watchlist.length}</strong>
          <span>Saved in watchlist</span>
        </Link>
        <Link className="profile-stat" to="/alert">
          <strong>{alerts.length}</strong>
          <span>Price alerts</span>
        </Link>
      </div>

      <div className="auth-card">
        <form onSubmit={save} noValidate>
          <Field
            id="profile-name"
            name="name"
            label="Name"
            type="text"
            value={form.name}
            error={touched.name && errors.name}
            onChange={(event) => { setForm({ ...form, name: event.target.value }); setStatus(''); setError(''); }}
            onBlur={() => setTouched({ ...touched, name: true })}
          />
          <Field
            id="profile-email"
            name="email"
            label="Email"
            type="email"
            value={form.email}
            error={touched.email && errors.email}
            onChange={(event) => { setForm({ ...form, email: event.target.value }); setStatus(''); setError(''); }}
            onBlur={() => setTouched({ ...touched, email: true })}
          />
          {error && <p className="form-error" role="alert">{error}</p>}
          {status && <p className="alert-success" role="status">{status}</p>}
          <button className="cta" type="submit">Save changes</button>
        </form>
      </div>
    </>
  );
}

function ClerkProfile() {
  const { isSignedIn } = useUser();

  return (
    <>
      {!isSignedIn ? (
        <>
          <h1>Sign in to your profile</h1>
          <SignInButton mode="modal">
            <button className="cta">Sign in or register</button>
          </SignInButton>
        </>
      ) : (
        <>
          <h1>My profile</h1>
          <UserProfile routing="path" path="/profile" />
        </>
      )}
    </>
  );
}
