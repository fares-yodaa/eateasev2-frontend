import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { Spinner, ErrorBox, EmptyState, Field } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';
import { amount, UNIT_NAMES } from '../../utils/format.js';

const validQuantity = (v) => Number(v) >= 0.01 && Number(v) <= 100000;

// Food the shopper already has at home. New plans use it before anything is bought.
export default function Kitchen() {
  const notify = useToast();
  const { data, error, loading, reload, setData } = useApi('/kitchen');
  const catalogue = useApi('/ingredients');
  const [form, setForm] = useState({ ingredientId: '', quantity: '' });
  const [errors, setErrors] = useState({});
  const [editing, setEditing] = useState(null); // { ingredientId, quantity }
  const [busy, setBusy] = useState(false);

  const items = useMemo(() => data?.items || [], [data]);
  const groups = useMemo(() => Object.entries(Object.groupBy(items, (i) => i.category)), [items]);
  const choices = useMemo(() => {
    const owned = new Set(items.map((i) => i.ingredientId));
    return Object.entries(Object.groupBy((catalogue.data?.ingredients || []).filter((i) => !owned.has(i.id)), (i) => i.category));
  }, [catalogue.data, items]);
  const chosen = catalogue.data?.ingredients.find((i) => i.id === Number(form.ingredientId));

  const save = async (ingredientId, quantity) => {
    setBusy(true);
    try {
      setData(await api('/kitchen/' + ingredientId, { method: 'PUT', body: { quantity: Number(quantity) } }));
      return true;
    } catch (err) {
      notify(err.message, 'error');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const add = async (e) => {
    e.preventDefault();
    const found = {};
    if (!chosen) found.ingredientId = 'Choose an ingredient';
    if (!validQuantity(form.quantity)) found.quantity = 'Enter an amount above 0';
    setErrors(found);
    if (Object.keys(found).length) return;
    if (await save(chosen.id, form.quantity)) {
      notify(chosen.name + ' added to your kitchen');
      setForm({ ingredientId: '', quantity: '' });
    }
  };

  const saveEdit = async () => {
    if (!validQuantity(editing.quantity)) return notify('Enter an amount above 0', 'error');
    if (await save(editing.ingredientId, editing.quantity)) setEditing(null);
  };

  const remove = async (item) => {
    try {
      await api('/kitchen/' + item.ingredientId, { method: 'DELETE' });
      setData({ items: items.filter((i) => i.ingredientId !== item.ingredientId) });
      notify(item.name + ' removed');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="container narrow page-pad">
      <div className="page-head">
        <div>
          <h1>My kitchen</h1>
          <p className="muted">Add the food you already have. New plans use it first, so you only buy the rest.</p>
        </div>
        <Link to="/plans/new" className="btn btn-primary">Plan with my kitchen</Link>
      </div>

      <form className="card kitchen-form" onSubmit={add} noValidate>
        <Field label="Ingredient" htmlFor="ingredient" error={errors.ingredientId || catalogue.error?.message}>
          <select id="ingredient" value={form.ingredientId} onChange={(e) => setForm({ ...form, ingredientId: e.target.value })}>
            <option value="">Choose…</option>
            {choices.map(([category, list]) => (
              <optgroup key={category} label={category}>{list.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</optgroup>
            ))}
          </select>
        </Field>
        <Field label={'Amount' + (chosen ? ' (' + UNIT_NAMES[chosen.baseUnit] + ')' : '')} htmlFor="quantity" error={errors.quantity}>
          <input id="quantity" type="number" min="0.01" step="any" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
        </Field>
        <button className="btn btn-primary" disabled={busy}>Add</button>
      </form>

      <ErrorBox error={error} onRetry={reload} />
      {loading && !data ? <Spinner /> : !error && items.length === 0 ? (
        <EmptyState title="Your kitchen is empty" text="Start with what you use most, like rice, oil or lentils." />
      ) : groups.map(([category, list]) => (
        <section className="card list kitchen-group" key={category}>
          <h4>{category}</h4>
          {list.map((i) => (
            <div className="kitchen-item" key={i.ingredientId}>
              <strong className="grow">{i.name}</strong>
              {editing?.ingredientId === i.ingredientId ? (
                <>
                  <input className="inline-input" type="number" min="0.01" step="any" autoFocus aria-label={'Amount of ' + i.name + ' in ' + UNIT_NAMES[i.unit]} value={editing.quantity} onChange={(e) => setEditing({ ...editing, quantity: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditing(null); }} />
                  <span className="muted small">{i.unit}</span>
                  <button className="link-btn" disabled={busy} onClick={saveEdit}>Save</button>
                  <button className="link-btn" onClick={() => setEditing(null)}>Cancel</button>
                </>
              ) : (
                <>
                  <span>{amount(i.quantity, i.unit)}</span>
                  <button className="link-btn" aria-label={'Edit ' + i.name} onClick={() => setEditing({ ingredientId: i.ingredientId, quantity: i.quantity })}>Edit</button>
                  <button className="link-btn danger" aria-label={'Remove ' + i.name} onClick={() => remove(i)}>Remove</button>
                </>
              )}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
