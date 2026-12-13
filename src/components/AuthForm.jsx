import { useState } from 'react';
import Field from './Field';
import { useApp } from '../context';
import { validateAccount } from '../utils';

const blank = { name: '', email: '', password: '' };

export default function AuthForm({ onSuccess, idPrefix = 'auth' }) {
  const { hasAccounts, register, login } = useApp();
  const [mode, setMode] = useState(hasAccounts ? 'login' : 'register');
  const [form, setForm] = useState(blank);
  const [touched, setTouched] = useState({});
  const [submitError, setSubmitError] = useState('');

  const errors = validateAccount({ mode, ...form });
  const invalid = Object.keys(errors).length > 0;

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setTouched({});
    setSubmitError('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setTouched({ name: true, email: true, password: true });
    if (invalid) return;

    const result = mode === 'register' ? register(form) : login(form);
    if (result?.error) {
      setSubmitError(result.error);
      return;
    }
    setSubmitError('');
    onSuccess?.();
  };

  const field = (name, label, type, autoComplete) => (
    <Field
      id={`${idPrefix}-${name}`}
      name={name}
      label={label}
      type={type}
      autoComplete={autoComplete}
      value={form[name]}
      error={touched[name] && errors[name]}
      onChange={(event) => {
        setForm({ ...form, [name]: event.target.value });
        setSubmitError('');
      }}
      onBlur={() => setTouched({ ...touched, [name]: true })}
    />
  );

  return (
    <div className="auth-card">
      <div className="auth-tabs" role="tablist" aria-label="Account mode">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          className={mode === 'register' ? 'auth-tab active' : 'auth-tab'}
          onClick={() => switchMode('register')}
        >
          Create account
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          className={mode === 'login' ? 'auth-tab active' : 'auth-tab'}
          onClick={() => switchMode('login')}
        >
          Sign in
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        {mode === 'register' && field('name', 'Name', 'text', 'name')}
        {field('email', 'Email', 'email', 'email')}
        {field('password', 'Password', 'password', mode === 'register' ? 'new-password' : 'current-password')}
        {submitError && <p className="form-error" role="alert">{submitError}</p>}
        <button className="cta" type="submit">
          {mode === 'register' ? 'Create account' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}
