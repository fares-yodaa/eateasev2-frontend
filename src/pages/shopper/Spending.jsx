import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../hooks/useApi.js';
import { Spinner, ErrorBox, EmptyState, Metric, Chips, HBars } from '../../components/ui.jsx';
import SpendingChart from '../../components/SpendingChart.jsx';
import { jd, fmtWeek } from '../../utils/format.js';

const RANGES = [4, 8, 12].map((value) => ({ value, label: value + ' weeks' }));

export default function Spending() {
  const [weeks, setWeeks] = useState(8);
  const { data, error, loading, reload } = useApi('/spending?weeks=' + weeks);
  const s = data?.summary;
  const left = s ? s.budget - s.planned : 0;

  return (
    <div className="container page-pad">
      <div className="page-head">
        <div>
          <h1>My spending</h1>
          <p className="muted">What your saved plans cost against the budgets you set. Every plan counts, so delete the ones you didn&apos;t use.</p>
        </div>
        <Link to="/plans/new" className="btn btn-primary">+ New plan</Link>
      </div>
      <Chips options={RANGES} value={weeks} onChange={setWeeks} ariaLabel="Time range" />
      <ErrorBox error={error} onRetry={reload} />
      {loading && !data && <Spinner />}
      {s?.plans === 0 && <EmptyState title="No plans in this period" text="Make a plan and its cost will show up here." />}
      {s?.plans > 0 && (
        <div className={loading ? 'refreshing' : ''}>
          <div className="grid-4 metrics">
            <Metric label="Planned" value={jd(s.planned)} sub={'across ' + s.plans + (s.plans === 1 ? ' plan' : ' plans')} />
            <Metric label={left >= 0 ? 'Under budget' : 'Over budget'} value={jd(Math.abs(left))} sub={'of ' + jd(s.budget) + ' budgeted'} />
            <Metric label="Per person / day" value={jd(s.perPersonDay)} sub="average" />
            <Metric label="Saved by my kitchen" value={jd(s.kitchenSaving)} sub="food you already had" />
          </div>
          <section className="card spend-card">
            <h2>Planned cost and budget per week (JOD)</h2>
            <SpendingChart weeks={data.weeks} />
            <details>
              <summary>Show as a table</summary>
              <table className="table">
                <thead><tr><th>Week of</th><th className="num">Plans</th><th className="num">Planned</th><th className="num">Budget</th></tr></thead>
                <tbody>{data.weeks.map((w) => <tr key={w.week}><td>{fmtWeek(w.week)}</td><td className="num">{w.plans}</td><td className="num">{jd(w.planned)}</td><td className="num">{jd(w.budget)}</td></tr>)}</tbody>
              </table>
            </details>
          </section>
          <div className="grid-2">
            <section className="card"><h2>By food category</h2><HBars data={data.categories} labelKey="category" valueKey="planned" format={jd} /></section>
            <section className="card"><h2>By supermarket</h2><HBars data={data.stores} labelKey="store" valueKey="planned" format={jd} /></section>
          </div>
        </div>
      )}
    </div>
  );
}
