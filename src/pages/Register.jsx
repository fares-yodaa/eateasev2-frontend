import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth, homeFor } from '../context/AuthContext.jsx';
import { Field, Chips } from '../components/ui.jsx';
import { validEmail, validatePassword } from '../utils/format.js';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '', role: params.get('role') === 'supermarket' ? 'supermarket' : 'shopper', city: 'Amman', storeName: '', storeBranch: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const validate = () => {
    const e = {};
    if (form.fullName.trim().length < 2) e.fullName = 'Enter your full name';
    if (!validEmail(form.email)) e.email = 'Enter a valid email';
    const pw = validatePassword(form.password);
    if (pw) e.password = pw;
    if (form.confirm !== form.password) e.confirm = 'Passwords do not match';
    if (form.role === 'supermarket') {
      if (form.storeName.trim().length < 2) e['store.name'] = 'Store name is required';
      if (form.storeBranch.trim().length < 2) e['store.branch'] = 'Branch is required';
    }
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    setServerError('');
    try {
      const payload = { fullName: form.fullName, email: form.email, password: form.password, role: form.role, city: form.city };
      if (form.role === 'supermarket') payload.store = { name: form.storeName, branch: form.storeBranch };
      const user = await register(payload);
      navigate(homeFor(user.role), { replace: true });
    } catch (err) {
      setServerError(err.message);
      setErrors(err.fieldErrors ? err.fieldErrors() : {});
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth container">
      <div className="card auth-card">
        <div className="tabs">
          <Link className="tab" to="/login">Sign in</Link>
          <span className="tab tab-on">Create account</span>
        </div>
        <h1>Create your account</h1>
        <p className="muted">Free for shoppers. Supermarkets are reviewed by our team.</p>
        {serverError && <div className="alert alert-error" role="alert">{serverError}</div>}
        <form onSubmit={submit} noValidate>
          <Field label="I am a">
            <Chips options={[{ value: 'shopper', label: 'Shopper' }, { value: 'supermarket', label: 'Supermarket' }]} value={form.role} onChange={(role) => setForm({ ...form, role })} ariaLabel="Account type" />
          </Field>
          <Field label="Full name" htmlFor="fullName" error={errors.fullName}>
            <input id="fullName" value={form.fullName} onChange={set('fullName')} autoComplete="name" />
          </Field>
          <Field label="Email" htmlFor="email" error={errors.email}>
            <input id="email" type="email" value={form.email} onChange={set('email')} autoComplete="email" />
          </Field>
          <div className="grid-2">
            <Field label="Password" htmlFor="password" error={errors.password} hint="8+ characters with a letter and a number">
              <input id="password" type="password" value={form.password} onChange={set('password')} autoComplete="new-password" />
            </Field>
            <Field label="Confirm password" htmlFor="confirm" error={errors.confirm}>
              <input id="confirm" type="password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />
            </Field>
          </div>
          <Field label="City" htmlFor="city">
            <select id="city" value={form.city} onChange={set('city')}>
              {['Amman', 'Zarqa', 'Irbid', 'Aqaba', 'Salt', 'Madaba', 'Jerash'].map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          {form.role === 'supermarket' && (
            <div className="grid-2">
              <Field label="Store name" htmlFor="storeName" error={errors['store.name'] || errors.store}>
                <input id="storeName" value={form.storeName} onChange={set('storeName')} placeholder="e.g. Al-Salam Market" />
              </Field>
              <Field label="Branch" htmlFor="storeBranch" error={errors['store.branch']}>
                <input id="storeBranch" value={form.storeBranch} onChange={set('storeBranch')} placeholder="e.g. Jubeiha" />
              </Field>
            </div>
          )}
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        </form>
      </div>
    </div>
  );
}
