import { useState } from 'react';
import { api } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { Spinner, ErrorBox, Modal, Tag } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';
import { jd } from '../../utils/format.js';

function Difference({ option }) {
  if (option.isCurrent) return <Tag tone="dark">Your store</Tag>;
  if (option.savesVsCurrent > 0) return <Tag tone="good">saves {jd(option.savesVsCurrent)}</Tag>;
  if (option.savesVsCurrent < 0) return <Tag tone="warn">+{jd(-option.savesVsCurrent)}</Tag>;
  return <Tag>same price</Tag>;
}

// The same meals priced at every supermarket, with a button to move the plan.
export default function CompareStores({ plan, onClose, onMoved }) {
  const notify = useToast();
  const { data, error, loading, reload } = useApi('/plans/' + plan.id + '/compare');
  const [busy, setBusy] = useState(false);

  const move = async (option) => {
    setBusy(true);
    try {
      const res = await api('/plans/' + plan.id + '/supermarket', { method: 'PUT', body: { supermarketId: option.supermarketId } });
      onMoved(res.plan);
    } catch (err) {
      notify(err.message, 'error');
      setBusy(false);
    }
  };

  return (
    <Modal title="Compare supermarkets" onClose={onClose}>
      <p className="muted">The same meals priced at each store today, in whole packs. Moving the plan keeps your meals and rebuilds the shopping list, so ticked items are cleared.</p>
      <ErrorBox error={error} onRetry={reload} />
      {loading && <Spinner label="Checking prices…" />}
      {data && (
        <ul className="swap-list">
          {data.options.map((o) => (
            <li key={o.supermarketId} className={o.available ? '' : 'store-unavailable'}>
              <div>
                <strong>{o.name} · {o.branch}</strong>
                <span className="muted small">{o.available ? jd(o.total) + (o.withinBudget ? ' · within budget' : ' · over budget') : o.reason}</span>
              </div>
              <div className="swap-side">
                {o.available ? <Difference option={o} /> : <Tag>Not available</Tag>}
                {o.available && !o.isCurrent && <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => move(o)}>Move here</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
