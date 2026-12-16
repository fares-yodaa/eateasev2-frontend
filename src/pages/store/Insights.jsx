import { useApi } from '../../hooks/useApi.js';
import { Spinner, ErrorBox, Metric, HBars, EmptyState } from '../../components/ui.jsx';
import { jd } from '../../utils/format.js';
import StoreBanner from './StoreBanner.jsx';

export default function Insights() {
  const { data, error, loading, reload } = useApi('/my-store/insights');
  if (loading) return <Spinner />;
  if (error) return <div className="container page-pad"><ErrorBox error={error} onRetry={reload} /></div>;
  return (
    <div className="container page-pad">
      <StoreBanner />
      <div className="page-head"><div><h1>Shopper insights</h1><p className="muted">How EatEase shoppers plan with your products.</p></div></div>
      <div className="grid-3 metrics">
        <Metric label="Plans built with your prices" value={data.plans} />
        <Metric label="Planned basket value" value={jd(data.planValue)} />
        <Metric label="Average shopper budget" value={jd(data.avgBudget)} />
      </div>
      <section className="card">
        <h2>Most planned products</h2>
        {data.topProducts.length === 0 ? <EmptyState title="No plans yet" text="Once shoppers pick your store, your top products appear here." /> : <HBars data={data.topProducts} labelKey="name" valueKey="packs" format={(v) => v + ' packs'} />}
      </section>
    </div>
  );
}
