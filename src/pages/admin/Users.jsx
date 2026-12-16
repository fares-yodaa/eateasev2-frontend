import { useState } from 'react';
import { api } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Spinner, ErrorBox, Tag, Chips } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';
import { fmtDate } from '../../utils/format.js';

export default function Users() {
  const { user: me } = useAuth();
  const notify = useToast();
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const params = new URLSearchParams();
  if (role) params.set('role', role);
  if (search) params.set('q', search);
  const { data, error, loading, reload } = useApi('/admin/users?' + params);

  const update = async (u, body, msg) => {
    try {
      await api('/admin/users/' + u.id, { method: 'PATCH', body });
      notify(msg);
      reload();
    } catch (err) {
      notify(err.message, 'error');
    }
  };
  const remove = async (u) => {
    if (!window.confirm('Delete ' + u.email + ' and all their data?')) return;
    try {
      await api('/admin/users/' + u.id, { method: 'DELETE' });
      notify('User deleted');
      reload();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="container page-pad">
      <div className="page-head"><div><h1>Users</h1><p className="muted">{data ? data.users.length + ' accounts' : ''}</p></div></div>
      <div className="toolbar row wrap gap">
        <form className="row gap grow" onSubmit={(e) => { e.preventDefault(); setSearch(q.trim()); }}>
          <input aria-label="Search users" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn btn-ghost">Search</button>
        </form>
        <Chips options={[{ value: '', label: 'All' }, { value: 'shopper', label: 'Shoppers' }, { value: 'supermarket', label: 'Supermarkets' }, { value: 'admin', label: 'Admins' }]} value={role} onChange={setRole} />
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <Spinner /> : (
        <div className="card table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Role</th><th>City</th><th className="num">Plans</th><th>Joined</th><th>Status</th><th className="num">Actions</th></tr></thead>
            <tbody>
              {data.users.map((u) => (
                <tr key={u.id} className={!u.isActive ? 'dim' : ''}>
                  <td><strong>{u.fullName}</strong><span className="muted small block">{u.email}</span></td>
                  <td><Tag tone={u.role === 'admin' ? 'dark' : 'default'}>{u.role}</Tag></td>
                  <td>{u.city}</td>
                  <td className="num">{u.plans}</td>
                  <td>{fmtDate(u.createdAt)}</td>
                  <td>{u.isActive ? <Tag tone="good">Active</Tag> : <Tag tone="warn">Deactivated</Tag>}</td>
                  <td className="num nowrap">
                    {u.id === me.id ? <span className="muted small">You</span> : (
                      <>
                        {u.role === 'shopper' && <button className="link-btn" onClick={() => update(u, { role: 'admin' }, u.fullName + ' is now an admin')}>Make admin</button>}
                        {u.role === 'admin' && <button className="link-btn" onClick={() => update(u, { role: 'shopper' }, u.fullName + ' is now a shopper')}>Make shopper</button>}
                        {u.role !== 'supermarket' && ' · '}
                        <button className="link-btn" onClick={() => update(u, { isActive: !u.isActive }, u.isActive ? 'Account deactivated' : 'Account reactivated')}>{u.isActive ? 'Deactivate' : 'Reactivate'}</button>
                        {' · '}<button className="link-btn danger" onClick={() => remove(u)}>Delete</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
