import { useState } from 'react';
import { api } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { Spinner, ErrorBox, Tag, Modal, Field, Chips } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';
import { fmtDate, validEmail } from '../../utils/format.js';

const EMPTY = { name: '', branch: '', city: 'Amman', address: '', ownerName: '', ownerEmail: '', ownerPassword: '' };

export default function Supermarkets() {
  const notify = useToast();
  const { data, error, loading, reload } = useApi('/admin/supermarkets');
  const [filter, setFilter] = useState('all');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});

  const setStatus = async (s, status) => {
    try {
      await api('/admin/supermarkets/' + s.id, { method: 'PATCH', body: { status } });
      notify(s.name + ' is now ' + status);
      reload();
    } catch (err) {
      notify(err.message, 'error');
    }
  };
  const remove = async (s) => {
    if (!window.confirm('Delete ' + s.name + ' (' + s.branch + ') and all its products?')) return;
    try {
      await api('/admin/supermarkets/' + s.id, { method: 'DELETE' });
      notify('Supermarket deleted');
      reload();
    } catch (err) {
      notify(err.message, 'error');
    }
  };
  const create = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Required';
    if (form.branch.trim().length < 2) e.branch = 'Required';
    if (form.ownerName.trim().length < 2) e.ownerName = 'Required';
    if (!validEmail(form.ownerEmail)) e.ownerEmail = 'Enter a valid email';
    if (form.ownerPassword.length < 8) e.ownerPassword = 'At least 8 characters';
    setErrors(e);
    if (Object.keys(e).length) return;
    try {
      await api('/admin/supermarkets', { method: 'POST', body: form });
      notify('Supermarket added');
      setAdding(false);
      setForm(EMPTY);
      reload();
    } catch (err) {
      setErrors(err.fieldErrors());
      notify(err.message, 'error');
    }
  };

  const list = (data?.supermarkets || []).filter((s) => filter === 'all' || s.status === filter);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <div className="container page-pad">
      <div className="page-head">
        <div><h1>Supermarkets</h1><p className="muted">Approve new stores, suspend stores that break the rules.</p></div>
        <button className="btn btn-primary" onClick={() => setAdding(true)}>+ Add supermarket</button>
      </div>
      <Chips options={['all', 'active', 'pending', 'suspended'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))} value={filter} onChange={setFilter} />
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <Spinner /> : (
        <div className="card table-wrap">
          <table className="table">
            <thead><tr><th>Store</th><th>Manager</th><th className="num">Products</th><th className="num">Plans</th><th>Joined</th><th>Status</th><th className="num">Actions</th></tr></thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.name}</strong><span className="muted small block">{s.branch} · {s.city}</span></td>
                  <td>{s.ownerEmail || '—'}</td>
                  <td className="num">{s.products}</td>
                  <td className="num">{s.plans}</td>
                  <td>{fmtDate(s.createdAt)}</td>
                  <td><Tag tone={s.status === 'active' ? 'good' : s.status === 'pending' ? 'warn' : 'default'}>{s.status}</Tag></td>
                  <td className="num nowrap">
                    {s.status !== 'active' && <button className="link-btn" onClick={() => setStatus(s, 'active')}>{s.status === 'pending' ? 'Approve' : 'Reactivate'}</button>}
                    {s.status === 'active' && <button className="link-btn" onClick={() => setStatus(s, 'suspended')}>Suspend</button>}
                    {' · '}<button className="link-btn danger" onClick={() => remove(s)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {adding && (
        <Modal title="Add supermarket" onClose={() => setAdding(false)}>
          <form onSubmit={create} noValidate>
            <div className="grid-2">
              <Field label="Store name" error={errors.name}><input value={form.name} onChange={set('name')} /></Field>
              <Field label="Branch" error={errors.branch}><input value={form.branch} onChange={set('branch')} /></Field>
              <Field label="City"><input value={form.city} onChange={set('city')} /></Field>
              <Field label="Address"><input value={form.address} onChange={set('address')} /></Field>
              <Field label="Manager name" error={errors.ownerName}><input value={form.ownerName} onChange={set('ownerName')} /></Field>
              <Field label="Manager email" error={errors.ownerEmail}><input value={form.ownerEmail} onChange={set('ownerEmail')} /></Field>
            </div>
            <Field label="Temporary password" error={errors.ownerPassword} hint="Share it with the manager; they can change it later"><input type="password" value={form.ownerPassword} onChange={set('ownerPassword')} /></Field>
            <div className="row end"><button className="btn btn-primary">Create store</button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
