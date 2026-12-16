import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { Spinner, ErrorBox, Metric, BarChart, HBars } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';
import { jd, timeAgo, fmtDate } from '../../utils/format.js';

export default function Dashboard() {
  const notify = useToast();
  const stats = useApi('/admin/stats');
  const activity = useApi('/admin/activity');

  const decide = async (s, status) => {
    try {
      await api('/admin/supermarkets/' + s.id, { method: 'PATCH', body: { status } });
      notify((status === 'active' ? 'Approved ' : 'Rejected ') + s.name);
      stats.reload();
      activity.reload();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const exportCsv = () => {
    const d = stats.data;
    const rows = [['metric', 'value'], ['users', d.users.total], ['shoppers', d.users.shoppers], ['active supermarkets', d.supermarkets.active], ['plans', d.plans.total], ['avg budget JOD', d.plans.avgBudget], ['avg plan cost JOD', d.plans.avgCost], ['under budget %', d.plans.underBudgetRate], ...d.plansPerWeek.map((w) => ['plans week of ' + w.week, w.plans])];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'eatease-report.csv';
    a.click();
  };

  if (stats.loading) return <Spinner />;
  if (stats.error) return <div className="container page-pad"><ErrorBox error={stats.error} onRetry={stats.reload} /></div>;
  const d = stats.data;

  return (
    <div className="container page-pad">
      <div className="page-head">
        <div><h1>Dashboard</h1><p className="muted">Overview of EatEase today · Signed in as Admin</p></div>
        <button className="btn btn-ghost" onClick={exportCsv}>Export report</button>
      </div>
      <div className="grid-4 metrics">
        <Metric label="Users" value={d.users.total} sub={'+' + d.users.newThisWeek + ' this week'} />
        <Metric label="Supermarkets" value={d.supermarkets.active} sub={d.supermarkets.pending + ' waiting for approval'} />
        <Metric label="Plans generated" value={d.plans.total} sub={d.plans.underBudgetRate + '% under budget'} />
        <Metric label="Kept under budget" value={jd(d.plans.totalSaved)} sub={'avg plan ' + jd(d.plans.avgCost) + ' / ' + jd(d.plans.avgBudget)} />
      </div>
      <div className="grid-2-1">
        <section className="card">
          <h2>Plans generated per week</h2>
          <BarChart data={d.plansPerWeek} labelKey="week" valueKey="plans" />
        </section>
        <section className="card">
          <h2>Pending approvals</h2>
          {d.pendingStores.length === 0 ? <p className="muted">Nothing to review.</p> : (
            <ul className="pending">
              {d.pendingStores.map((s) => (
                <li key={s.id}>
                  <div><strong>{s.name} · {s.branch}</strong><span className="muted small block">{s.email} · {fmtDate(s.created_at)}</span></div>
                  <div className="row gap"><button className="btn btn-primary btn-sm" onClick={() => decide(s, 'active')}>Approve</button><button className="btn btn-ghost btn-sm" onClick={() => decide(s, 'suspended')}>Reject</button></div>
                </li>
              ))}
            </ul>
          )}
          <Link to="/admin/supermarkets" className="small">Manage supermarkets →</Link>
        </section>
      </div>
      <div className="grid-3">
        <section className="card"><h2>Top recipes</h2><HBars data={d.topRecipes} labelKey="title" valueKey="n" format={(v) => v + '×'} /></section>
        <section className="card"><h2>Budgets</h2><HBars data={d.budgetBands} labelKey="band" valueKey="n" format={(v) => v + ' plans'} /></section>
        <section className="card"><h2>Plans by supermarket</h2><HBars data={d.storeShare} labelKey="store" valueKey="n" /></section>
      </div>
      <section className="card">
        <h2>Recent activity</h2>
        <ul className="activity">
          {(activity.data?.activity || []).map((a) => (
            <li key={a.id}><span className="dot" aria-hidden="true" /><span className="grow">{a.details}</span><span className="muted small">{a.actor || 'System'} · {timeAgo(a.created_at)}</span></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
