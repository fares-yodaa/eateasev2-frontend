import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api/client.js';
import { Field, Chips, Spinner, ErrorBox } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';
import { jd } from '../../utils/format.js';

const DEFAULTS = { budget: 35, periodDays: 7, supermarketId: '', householdSize: 4, allergies: [], diet: 'none', maxPrepMinutes: 90, mealsPerDay: 2, cuisines: [], disliked: [], leftovers: true };
const ALLERGIES = [['gluten', 'Gluten'], ['dairy', 'Dairy'], ['egg', 'Eggs'], ['nuts', 'Nuts'], ['sesame', 'Sesame'], ['fish', 'Fish']];
const STEPS = ['Budget', 'Household', 'Your plan'];

export default function NewPlan() {
  const navigate = useNavigate();
  const notify = useToast();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(DEFAULTS);
  const [stores, setStores] = useState([]);
  const [kitchenCount, setKitchenCount] = useState(0);
  const [useKitchen, setUseKitchen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [errors, setErrors] = useState({});
  const [generating, setGenerating] = useState(false);
  const [tooLow, setTooLow] = useState(null);
  const [serverError, setServerError] = useState(null);
  const [dislikeInput, setDislikeInput] = useState('');

  useEffect(() => {
    Promise.all([api('/supermarkets'), api('/preferences'), api('/kitchen')])
      .then(([s, p, k]) => {
        setStores(s.supermarkets);
        setKitchenCount(k.items.length);
        const prefs = p.preferences || {};
        setForm((f) => ({ ...f, ...Object.fromEntries(Object.entries(prefs).filter(([, v]) => v !== null)), supermarketId: prefs.supermarketId || s.supermarkets[0]?.id || '' }));
      })
      .catch(setLoadError)
      .finally(() => setLoading(false));
  }, []);

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const validateStep = () => {
    const e = {};
    if (step === 0) {
      const b = Number(form.budget);
      if (!b || b <= 0) e.budget = 'Enter a budget above 0';
      else if (b > 10000) e.budget = 'That budget is too large';
      if (!form.supermarketId) e.supermarketId = 'Choose a supermarket';
    }
    if (step === 1 && !(form.householdSize >= 1 && form.householdSize <= 12)) e.householdSize = 'Household size must be 1 to 12';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => validateStep() && setStep(step + 1);

  const generate = async (override = {}) => {
    const body = { ...form, ...override, budget: Number(override.budget ?? form.budget), supermarketId: Number(form.supermarketId), useKitchen: useKitchen && kitchenCount > 0 };
    setGenerating(true);
    setTooLow(null);
    setServerError(null);
    setStep(2);
    try {
      const { plan } = await api('/plans', { method: 'POST', body });
      notify('Plan ready: ' + jd(plan.total) + ' of ' + jd(plan.budget));
      navigate('/plans/' + plan.id);
    } catch (err) {
      if (err.body?.code === 'BUDGET_TOO_LOW') setTooLow(err.body);
      else setServerError(err);
    } finally {
      setGenerating(false);
    }
  };

  const addDislike = () => {
    const v = dislikeInput.trim();
    if (v.length >= 2 && !form.disliked.includes(v)) set('disliked')([...form.disliked, v]);
    setDislikeInput('');
  };

  if (loading) return <Spinner />;
  if (loadError) return <div className="container page-pad"><ErrorBox error={loadError} onRetry={() => window.location.reload()} /></div>;
  const store = stores.find((s) => s.id === Number(form.supermarketId));

  return (
    <div className="container narrow page-pad">
      <ol className="stepper" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s} className={i === step ? 'on' : i < step ? 'done' : ''}><span>{i + 1}</span>{s}</li>
        ))}
      </ol>

      {step === 0 && (
        <section className="card form-card">
          <h1>What&apos;s your budget?</h1>
          <p className="muted">We&apos;ll plan meals and a shopping list that stay under this amount.</p>
          <Field label="Budget for the period (JOD)" htmlFor="budget" error={errors.budget}>
            <div className="input-prefix"><span>JD</span><input id="budget" type="number" min="1" step="0.5" value={form.budget} onChange={(e) => set('budget')(e.target.value)} /></div>
          </Field>
          <Chips options={[20, 30, 35, 50].map((v) => ({ value: v, label: 'JD ' + v }))} value={Number(form.budget)} onChange={set('budget')} ariaLabel="Quick budget" />
          <Field label="Plan length">
            <Chips options={[{ value: 3, label: '3 days' }, { value: 5, label: '5 days' }, { value: 7, label: '1 week' }, { value: 14, label: '2 weeks' }]} value={form.periodDays} onChange={set('periodDays')} />
          </Field>
          <Field label="Supermarket" htmlFor="store" error={errors.supermarketId} hint={store ? store.productCount + ' products with live prices' : null}>
            <select id="store" value={form.supermarketId} onChange={(e) => set('supermarketId')(e.target.value)}>
              <option value="">Choose…</option>
              {stores.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.branch}</option>)}
            </select>
          </Field>
          <div className="row end"><button className="btn btn-primary" onClick={next}>Next</button></div>
        </section>
      )}

      {step === 1 && (
        <section className="card form-card">
          <h1>Tell us about your household</h1>
          <p className="muted">8 quick questions so every meal fits.</p>
          <div className="q"><h3>1. How many people?</h3>
            <Chips options={[1, 2, 3, 4, 5, 6, 8].map((n) => ({ value: n, label: n === 8 ? '6+' : String(n) }))} value={form.householdSize} onChange={set('householdSize')} />
            {errors.householdSize && <p className="field-error">{errors.householdSize}</p>}
          </div>
          <div className="q"><h3>2. Any allergies?</h3>
            <Chips multiple options={ALLERGIES.map(([value, label]) => ({ value, label }))} value={form.allergies} onChange={set('allergies')} />
          </div>
          <div className="q"><h3>3. Diet</h3>
            <Chips options={[{ value: 'none', label: 'Anything (halal)' }, { value: 'pescatarian', label: 'Pescatarian' }, { value: 'vegetarian', label: 'Vegetarian' }, { value: 'vegan', label: 'Vegan' }]} value={form.diet} onChange={set('diet')} />
          </div>
          <div className="q"><h3>4. Cooking time per meal</h3>
            <Chips options={[{ value: 30, label: '< 30 min' }, { value: 45, label: '30–45 min' }, { value: 60, label: '< 1 hour' }, { value: 90, label: '< 1.5 hours' }, { value: 240, label: 'No limit' }]} value={form.maxPrepMinutes} onChange={set('maxPrepMinutes')} />
          </div>
          <div className="q"><h3>5. Meals per day</h3>
            <Chips options={[{ value: 1, label: 'Dinner' }, { value: 2, label: 'Lunch + dinner' }, { value: 3, label: 'All 3 meals' }]} value={form.mealsPerDay} onChange={set('mealsPerDay')} />
          </div>
          <div className="q"><h3>6. Favourite cuisines</h3>
            <Chips multiple options={['Jordanian', 'Levantine', 'Palestinian', 'Gulf', 'Italian', 'International']} value={form.cuisines} onChange={set('cuisines')} />
          </div>
          <div className="q"><h3>7. Ingredients you dislike</h3>
            <div className="row gap">
              <input aria-label="Disliked ingredient" placeholder="e.g. mushrooms" value={dislikeInput} onChange={(e) => setDislikeInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addDislike())} />
              <button type="button" className="btn btn-ghost" onClick={addDislike}>Add</button>
            </div>
            <div className="chips">{form.disliked.map((d) => <button type="button" key={d} className="chip chip-on" onClick={() => set('disliked')(form.disliked.filter((x) => x !== d))}>{d} ✕</button>)}</div>
          </div>
          <div className="q"><h3>8. Is cooking extra for leftovers OK?</h3>
            <Chips options={[{ value: true, label: 'Yes, cook once eat twice' }, { value: false, label: 'No' }]} value={form.leftovers} onChange={set('leftovers')} />
          </div>
          <div className="q"><h3>Food you already have</h3>
            {kitchenCount > 0 ? (
              <label className="check">
                <input type="checkbox" checked={useKitchen} onChange={(e) => setUseKitchen(e.target.checked)} />
                Use the {kitchenCount} {kitchenCount === 1 ? 'item' : 'items'} in my kitchen first
              </label>
            ) : <p className="muted">Your kitchen is empty. <Link to="/kitchen">Add food you have at home</Link> to spend less.</p>}
          </div>
          <div className="row between">
            <button className="btn btn-ghost" onClick={() => setStep(0)}>Back</button>
            <button className="btn btn-primary" onClick={() => validateStep() && generate()}>Generate plan</button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="card form-card">
          {generating && <Spinner label={'Building your plan at ' + (store?.name || 'your supermarket') + '…'} />}
          {serverError && (
            <>
              <h1>We couldn&apos;t build that plan</h1>
              <ErrorBox error={serverError} />
              <button className="btn btn-ghost" onClick={() => setStep(1)}>Change answers</button>
            </>
          )}
          {tooLow && (
            <div className="too-low">
              <span className="tag tag-warn">Budget too low</span>
              <h1>JD {Number(form.budget).toFixed(2)} isn&apos;t enough for this plan</h1>
              <p className="muted">{tooLow.error}</p>
              <div className="grid-3 small-gap">
                <button className="card option" onClick={() => { set('budget')(tooLow.minimumBudget); generate({ budget: tooLow.minimumBudget }); }}>
                  <strong>Use JD {tooLow.minimumBudget}</strong><span className="muted">Cheapest plan that fits</span>
                </button>
                <button className="card option" onClick={() => { set('mealsPerDay')(Math.max(1, form.mealsPerDay - 1)); generate({ mealsPerDay: Math.max(1, form.mealsPerDay - 1) }); }} disabled={form.mealsPerDay === 1}>
                  <strong>Fewer meals a day</strong><span className="muted">Plan {Math.max(1, form.mealsPerDay - 1)} meal(s) per day</span>
                </button>
                <button className="card option" onClick={() => setStep(0)}>
                  <strong>Change supermarket</strong><span className="muted">Prices differ between stores</span>
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
