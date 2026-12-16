import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { Spinner, ErrorBox, EmptyState, Tag, Chips } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';
import { jd, fmtDate, cap } from '../../utils/format.js';

const FILTERS = [{ value: 'all', label: 'All' }, { value: 'month', label: 'Last 30 days' }, { value: 'under', label: 'Under budget' }];

export default function SavedPlans() {
  const notify = useToast();
  const [filter, setFilter] = useState('all');
  const [status, setStatus] = useState('all');
  const { data, error, loading, reload } = useApi('/plans?filter=' + filter + '&status=' + status);

  const remove = async (p) => {
    if (!window.confirm('Delete "' + p.name + '"? This cannot be undone.')) return;
    try {
      await api('/plans/' + p.id, { method: 'DELETE' });
      notify('Plan deleted');
      reload();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const plans = data?.plans || [];
  const spent = plans.reduce((s, p) => s + p.total, 0);
  const saved = plans.reduce((s, p) => s + Math.max(0, p.budget - p.total), 0);

  return (
    <div className="container page-pad">
      <div className="page-head">
        <div>
          <h1>My saved plans</h1>
          <p className="muted">Every plan you generate is saved here{plans.length ? ' · ' + jd(spent) + ' planned · ' + jd(saved) + ' kept under budget' : ''}.</p>
        </div>
        <Link to="/plans/new" className="btn btn-primary">+ New plan</Link>
      </div>
      <div className="row between wrap gap toolbar">
        <Chips options={FILTERS.map((f) => ({ ...f, label: f.label + (f.value === filter && data ? ' (' + data.total + ')' : '') }))} value={filter} onChange={setFilter} ariaLabel="Filter plans" />
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="select-sm">
          <option value="all">Active + archived</option>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </select>
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <Spinner /> : plans.length === 0 ? (
        <EmptyState title="No saved plans yet" text="Set a budget, answer 8 questions and we'll build your first week." action={<Link to="/plans/new" className="btn btn-primary">Plan my week</Link>} />
      ) : (
        <div className="grid-2">
          {plans.map((p) => (
            <article className="card plan-card" key={p.id}>
              <div className="row between">
                <div>
                  <h3>{p.name}</h3>
                  <p className="muted small">{p.supermarket} · {p.householdSize} people · {p.diet === 'none' ? 'Halal' : cap(p.diet)}{p.allergies.length ? ' · No ' + p.allergies.join(', ') : ''}</p>
                </div>
                {p.status === 'archived' ? <Tag>Archived</Tag> : <Tag tone="dark">Active</Tag>}
              </div>
              <div className="chips small">{p.recipes.map((r) => <span key={r} className="chip chip-static">{r}</span>)}</div>
              <div className="row between plan-cost">
                <span><strong>{jd(p.total)}</strong> <span className="muted">of {jd(p.budget)}</span></span>
                <Tag tone={p.total <= p.budget ? 'good' : 'warn'}>{p.total <= p.budget ? 'Under budget' : 'Over budget'}</Tag>
              </div>
              <div className="row gap card-actions">
                <Link to={'/plans/' + p.id} className="btn btn-primary btn-sm">Open</Link>
                <span className="muted small grow">{fmtDate(p.createdAt)}</span>
                <button className="btn btn-ghost btn-sm" onClick={() => remove(p)}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
