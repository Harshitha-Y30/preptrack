import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage, getFieldErrors } from '../api/client';
import { ErrorNote, Field, Icon } from '../components/ui.jsx';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setBusy(true);
    try {
      if (isRegister) await register(form.name, form.email, form.password);
      else await login(form.email, form.password);
    } catch (err) {
      setError(getErrorMessage(err));
      setFieldErrors(getFieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <section className="auth-intro">
        <h1><Link to="/" className="plain-link">PrepTrack</Link></h1>
        <p>Log what you study, record every mock test, and see which subjects need work before the exam.</p>
        <ul className="features">
          <li><span><Icon name="repeat" size={18} /></span>Topics come back for revision after 1, 3, 7 and 15 days.</li>
          <li><span><Icon name="target" size={18} /></span>Weak subjects rise to the top of your dashboard.</li>
          <li><span><Icon name="tests" size={18} /></span>Every mock test becomes a trend you can see.</li>
        </ul>
      </section>

      <form className="auth-card" onSubmit={submit} noValidate>
        <Link to="/" className="back-link">← Back to home</Link>
        <h2>{isRegister ? 'Create your account' : 'Log in'}</h2>
        <ErrorNote message={error && !Object.keys(fieldErrors).length ? error : ''} />
        {isRegister && (
          <Field label="Name" error={fieldErrors.name}>
            <input value={form.name} onChange={set('name')} autoComplete="name" required />
          </Field>
        )}
        <Field label="Email" error={fieldErrors.email}>
          <input type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
        </Field>
        <Field label="Password" error={fieldErrors.password}>
          <input type="password" value={form.password} onChange={set('password')} autoComplete={isRegister ? 'new-password' : 'current-password'} required />
        </Field>
        {isRegister && <p className="hint">At least 8 characters, with a letter and a number.</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
        </button>
        <p className="switch">
          {isRegister ? 'Already have an account?' : 'New here?'}{' '}
          <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Create an account'}</Link>
        </p>
      </form>
    </div>
  );
}
