import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, download } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { Spinner, ErrorBox, BudgetBar, Tag, Modal, Metric } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';
import CompareStores from './CompareStores.jsx';
import { jd, amount, dayName, cap, fmtDate } from '../../utils/format.js';

export default function PlanView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useToast();
  const { data, error, loading, reload, setData } = useApi('/plans/' + id);
  const [tab, setTab] = useState('meals');
  const [swap, setSwap] = useState(null); // { meal, options, loading }
  const [busy, setBusy] = useState(false);
  const [comparing, setComparing] = useState(false);
  const plan = data?.plan;

  const days = useMemo(() => {
    if (!plan) return [];
    return Array.from({ length: plan.periodDays }, (_, d) => {
      const meals = plan.meals.filter((m) => m.day === d);
      return { d, meals, cost: meals.reduce((s, m) => s + m.cost, 0) };
    });
  }, [plan]);

  const groups = useMemo(() => {
    const g = {};
    for (const it of plan?.shoppingList || []) (g[it.category] ||= []).push(it);
    return Object.entries(g);
  }, [plan]);

  if (loading && !plan) return <Spinner />;
  if (error) return <div className="container page-pad"><ErrorBox error={error} onRetry={reload} /><Link to="/plans">Back to my plans</Link></div>;

  const checkedCount = plan.shoppingList.filter((i) => i.checked).length;
  const under = plan.total <= plan.budget;
  const perPersonDay = plan.total / plan.householdSize / plan.periodDays;
  // only show substitutions whose replacement is still on the list (later meal swaps can remove them)
  const subs = (plan.preferences.substitutionsApplied || []).filter((x) => plan.shoppingList.some((i) => i.ingredientId === x.toIngredientId));

  const openSwap = async (meal) => {
    setSwap({ meal, options: [], loading: true });
    try {
      const { options } = await api('/plans/' + plan.id + '/meals/' + meal.id + '/alternatives');
      setSwap({ meal, options, loading: false });
    } catch (err) {
      setSwap(null);
      notify(err.message, 'error');
    }
  };

  const doSwap = async (recipeId) => {
    setBusy(true);
    try {
      const res = await api('/plans/' + plan.id + '/meals/' + swap.meal.id, { method: 'PUT', body: { recipeId } });
      setData(res);
      setSwap(null);
      notify('Meal swapped. New total ' + jd(res.plan.total));
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleItem = async (item) => {
    const checked = !item.checked;
    setData({ plan: { ...plan, shoppingList: plan.shoppingList.map((i) => (i.id === item.id ? { ...i, checked } : i)) } }); // optimistic
    try {
      await api('/plans/' + plan.id + '/items/' + item.id, { method: 'PATCH', body: { checked } });
    } catch (err) {
      notify(err.message, 'error');
      reload();
    }
  };

  const regenerate = async () => {
    setBusy(true);
    try {
      const res = await api('/plans/' + plan.id + '/regenerate', { method: 'POST' });
      notify('New plan generated');
      navigate('/plans/' + res.plan.id);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const takeFood = async () => {
    if (!window.confirm('Take this food out of your kitchen? After that you can no longer swap meals or change the supermarket in this plan.')) return;
    setBusy(true);
    try {
      setData(await api('/plans/' + plan.id + '/take-from-kitchen', { method: 'POST' }));
      notify('Your kitchen is up to date');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const archive = async () => {
    try {
      const res = await api('/plans/' + plan.id, { method: 'PATCH', body: { status: plan.status === 'active' ? 'archived' : 'active' } });
      setData(res);
      notify(res.plan.status === 'archived' ? 'Plan archived' : 'Plan restored');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const downloadPdf = async () => {
    try {
      await download('/plans/' + plan.id + '/pdf', 'eatease-plan-' + plan.id + '.pdf');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="container page-pad plan-page">
      <div className="page-head">
        <div>
          <p className="crumbs"><Link to="/plans">My plans</Link> / {plan.name}</p>
          <h1>Your {plan.periodDays}-day meal plan</h1>
          <p className="muted">{plan.supermarket.name} · {plan.supermarket.branch} · {plan.householdSize} people · {plan.preferences.diet === 'none' ? 'Halal' : cap(plan.preferences.diet)}{plan.preferences.allergies?.length ? ' · No ' + plan.preferences.allergies.join(', ') : ''} · {fmtDate(plan.createdAt)}</p>
        </div>
        <div className="row gap wrap no-print">
          <button className="btn btn-ghost" onClick={() => setComparing(true)} disabled={!!plan.kitchen.takenAt}>Compare supermarkets</button>
          <button className="btn btn-ghost" onClick={downloadPdf}>Download PDF</button>
          <button className="btn btn-ghost" onClick={() => { setTab('list'); setTimeout(() => window.print(), 50); }}>Print list</button>
          <button className="btn btn-ghost" onClick={archive}>{plan.status === 'active' ? 'Archive' : 'Restore'}</button>
          <button className="btn btn-primary" onClick={regenerate} disabled={busy}>Regenerate</button>
        </div>
      </div>

      <div className="grid-4 metrics">
        <Metric label="Total" value={jd(plan.total)} sub={'of ' + jd(plan.budget) + ' budget'} />
        <Metric label={under ? 'Left over' : 'Over budget'} value={jd(Math.abs(plan.remaining))} sub={under ? 'stays in your pocket' : 'consider a swap'} />
        <Metric label="Per person / day" value={jd(perPersonDay)} sub={plan.mealsPerDay + ' meals a day'} />
        <Metric label="Shopping" value={checkedCount + ' / ' + plan.shoppingList.length} sub="items picked" />
      </div>
      <BudgetBar total={plan.total} budget={plan.budget} />

      {subs.length > 0 && (
        <div className="alert alert-info no-print">
          <strong>Smart savings applied:</strong>{' '}
          {subs.map((s) => s.from + ' → ' + s.to + ' (saves ' + jd(s.saves) + ')').join(' · ')}
        </div>
      )}

      {plan.kitchen.used.length > 0 && (
        <div className="alert alert-kitchen no-print">
          <span>
            <strong>From your kitchen{plan.kitchen.saves > 0 ? ' (saves ' + jd(plan.kitchen.saves) + ')' : ''}:</strong>{' '}
            {plan.kitchen.used.map((k) => k.name + ' ' + amount(k.quantity, k.unit)).join(' · ')}
          </span>
          {plan.kitchen.takenAt ? <Tag tone="good">Taken out</Tag> : <button className="btn btn-ghost btn-sm" disabled={busy} onClick={takeFood}>I&apos;ve used this food</button>}
        </div>
      )}

      <div className="seg no-print" role="tablist">
        <button role="tab" aria-selected={tab === 'meals'} className={tab === 'meals' ? 'on' : ''} onClick={() => setTab('meals')}>Meals</button>
        <button role="tab" aria-selected={tab === 'list'} className={tab === 'list' ? 'on' : ''} onClick={() => setTab('list')}>Shopping list</button>
      </div>

      {tab === 'meals' && (
        <div className="days">
          {days.map(({ d, meals, cost }) => (
            <section className="card day" key={d}>
              <div className="day-head"><h3>{dayName(d)}</h3><span className="muted">{jd(cost)}</span></div>
              {meals.map((m) => (
                <div className="meal" key={m.id}>
                  <div className="meal-thumb" aria-hidden="true">{m.title[0]}</div>
                  <div className="meal-main">
                    <span className="meal-slot">{cap(m.slot)}{m.isLeftover ? ' · leftovers' : ''}</span>
                    <Link to={'/recipes/' + m.recipeId + '?supermarketId=' + plan.supermarket.id + '&servings=' + m.servings + '&plan=' + plan.id} className="meal-title">{m.title}</Link>
                    <span className="muted small">{m.isLeftover ? "From yesterday's dinner" : m.prepMinutes + ' min · ' + m.cuisine + (m.servings > plan.householdSize ? ' · cook double' : '')}</span>
                  </div>
                  <div className="meal-side">
                    <span className="meal-cost">{m.isLeftover ? 'JD 0.00' : jd(m.cost)}</span>
                    {!m.isLeftover && !plan.kitchen.takenAt && <button className="link-btn" onClick={() => openSwap(m)}>Swap</button>}
                  </div>
                </div>
              ))}
            </section>
          ))}
        </div>
      )}

      {tab === 'list' && (
        <div className="card list print-area">
          <div className="print-only"><h2>EatEase shopping list · {plan.supermarket.name} {plan.supermarket.branch}</h2><p>Total {jd(plan.total)} of {jd(plan.budget)}</p></div>
          {groups.map(([cat, items]) => (
            <div key={cat} className="list-group">
              <h4>{cat}</h4>
              {items.map((it) => (
                <label key={it.id} className={'list-item' + (it.checked ? ' checked' : '')}>
                  <input type="checkbox" checked={it.checked} onChange={() => toggleItem(it)} />
                  <span className="list-name">
                    <strong>{it.packs} × {it.productName}</strong>
                    <span className="muted small">need {it.quantityNeeded} {it.unit} · {jd(it.unitPrice)} each</span>
                  </span>
                  <span className="list-cost">{jd(it.lineCost)}</span>
                </label>
              ))}
            </div>
          ))}
          {plan.shoppingList.length === 0 && <p className="muted">Nothing to buy. Everything is already in your kitchen.</p>}
          {plan.kitchen.used.length > 0 && (
            <div className="list-group">
              <h4>Already in your kitchen</h4>
              {plan.kitchen.used.map((k) => (
                <div key={k.ingredientId} className="kitchen-item"><span className="grow">{k.name}</span><span className="muted">{amount(k.quantity, k.unit)}</span></div>
              ))}
            </div>
          )}
          <div className="list-total"><span>Total</span><strong>{jd(plan.total)}</strong></div>
        </div>
      )}

      {comparing && (
        <CompareStores
          plan={plan}
          onClose={() => setComparing(false)}
          onMoved={(moved) => {
            setData({ plan: moved });
            setComparing(false);
            notify('Plan moved to ' + moved.supermarket.name + '. New total ' + jd(moved.total));
          }}
        />
      )}

      {swap && (
        <Modal title={'Swap ' + swap.meal.title} onClose={() => setSwap(null)}>
          <p className="muted">{dayName(swap.meal.day)} · {cap(swap.meal.slot)} · currently {jd(swap.meal.cost)}. Cheapest options first; the plan total updates with whole packs.</p>
          {swap.loading ? <Spinner label="Finding alternatives…" /> : swap.options.length === 0 ? <p>No other recipes fit your preferences here.</p> : (
            <ul className="swap-list">
              {swap.options.map((o) => (
                <li key={o.recipeId}>
                  <div>
                    <strong>{o.title}</strong>
                    <span className="muted small">{o.prepMinutes} min · {o.cuisine} · meal {jd(o.mealCost)}</span>
                  </div>
                  <div className="swap-side">
                    <Tag tone={o.delta <= 0 ? 'good' : o.withinBudget ? 'default' : 'warn'}>{o.delta <= 0 ? 'saves ' + jd(-o.delta) : '+' + jd(o.delta)}</Tag>
                    <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => doSwap(o.recipeId)}>Choose</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Modal>
      )}
    </div>
  );
}
