import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api/client.js';
import { Field, Spinner, ErrorBox, Chips } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';

const EMPTY = { title: '', mealType: 'main', cuisine: 'Jordanian', prepMinutes: 30, servings: 4, description: '', imageUrl: '', isPublished: true, instructions: [''], ingredients: [] };

export default function RecipeForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useToast();
  const [form, setForm] = useState(EMPTY);
  const [catalogue, setCatalogue] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    const jobs = [api('/ingredients')];
    if (id) jobs.push(api('/recipes/' + id));
    Promise.all(jobs)
      .then(([ing, rec]) => {
        setCatalogue(ing.ingredients);
        if (rec) {
          const r = rec.recipe;
          setForm({ title: r.title, mealType: r.mealType, cuisine: r.cuisine, prepMinutes: r.prepMinutes, servings: r.baseServings, description: r.description || '', imageUrl: r.imageUrl || '', isPublished: r.isPublished, instructions: r.instructions.length ? r.instructions : [''], ingredients: r.ingredients.map((i) => ({ ingredientId: i.ingredientId, quantity: i.quantity })) });
        }
      })
      .catch(setLoadError)
      .finally(() => setLoading(false));
  }, [id]);

  const set = (k) => (e) => setForm({ ...form, [k]: e?.target ? e.target.value : e });
  const unit = (ingId) => catalogue.find((c) => c.id === Number(ingId))?.baseUnit || '';

  const submit = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (form.title.trim().length < 3) e.title = 'Title is too short';
    if (!(form.prepMinutes > 0)) e.prepMinutes = 'Enter minutes';
    const steps = form.instructions.map((s) => s.trim()).filter(Boolean);
    if (!steps.length) e.instructions = 'Add at least one step';
    const ings = form.ingredients.filter((i) => i.ingredientId);
    if (!ings.length) e.ingredients = 'Add at least one ingredient';
    if (ings.some((i) => !(Number(i.quantity) > 0))) e.ingredients = 'Every ingredient needs a quantity above 0';
    if (new Set(ings.map((i) => Number(i.ingredientId))).size !== ings.length) e.ingredients = 'Each ingredient can only be listed once';
    setErrors(e);
    if (Object.keys(e).length) return;
    const body = { ...form, prepMinutes: Number(form.prepMinutes), servings: Number(form.servings), instructions: steps, ingredients: ings.map((i) => ({ ingredientId: Number(i.ingredientId), quantity: Number(i.quantity) })) };
    try {
      await api(id ? '/recipes/' + id : '/recipes', { method: id ? 'PUT' : 'POST', body });
      notify('Recipe saved');
      navigate('/admin/recipes');
    } catch (err) {
      setErrors(err.fieldErrors());
      notify(err.message, 'error');
    }
  };

  if (loading) return <Spinner />;
  if (loadError) return <div className="container page-pad"><ErrorBox error={loadError} /></div>;
  return (
    <div className="container narrow page-pad">
      <p className="crumbs"><Link to="/admin/recipes">Recipes</Link> / {id ? form.title : 'New recipe'}</p>
      <form className="card form-card" onSubmit={submit} noValidate>
        <h1>{id ? 'Edit recipe' : 'New recipe'}</h1>
        <div className="grid-2">
          <Field label="Title" htmlFor="title" error={errors.title}><input id="title" value={form.title} onChange={set('title')} /></Field>
          <Field label="Cuisine" htmlFor="cuisine"><input id="cuisine" value={form.cuisine} onChange={set('cuisine')} /></Field>
          <Field label="Prep time (min)" htmlFor="prep" error={errors.prepMinutes}><input id="prep" type="number" value={form.prepMinutes} onChange={set('prepMinutes')} /></Field>
          <Field label="Servings (quantities are for this many)" htmlFor="servings"><input id="servings" type="number" value={form.servings} onChange={set('servings')} /></Field>
        </div>
        <Field label="Meal type"><Chips options={[{ value: 'breakfast', label: 'Breakfast' }, { value: 'main', label: 'Lunch / dinner' }]} value={form.mealType} onChange={set('mealType')} /></Field>
        <Field label="Description" htmlFor="description"><textarea id="description" rows="2" value={form.description} onChange={set('description')} /></Field>
        <Field label="Image URL (optional)" htmlFor="imageUrl" error={errors.imageUrl}><input id="imageUrl" value={form.imageUrl} onChange={set('imageUrl')} /></Field>

        <h3>Ingredients</h3>
        {errors.ingredients && <p className="field-error">{errors.ingredients}</p>}
        {form.ingredients.map((ing, i) => (
          <div className="row gap ing-row" key={i}>
            <select aria-label="Ingredient" value={ing.ingredientId} onChange={(e) => setForm({ ...form, ingredients: form.ingredients.map((x, j) => (j === i ? { ...x, ingredientId: e.target.value } : x)) })}>
              <option value="">Choose…</option>
              {catalogue.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input aria-label="Quantity" type="number" className="qty" value={ing.quantity} onChange={(e) => setForm({ ...form, ingredients: form.ingredients.map((x, j) => (j === i ? { ...x, quantity: e.target.value } : x)) })} />
            <span className="muted unit">{unit(ing.ingredientId)}</span>
            <button type="button" className="icon-btn" aria-label="Remove ingredient" onClick={() => setForm({ ...form, ingredients: form.ingredients.filter((_, j) => j !== i) })}>✕</button>
          </div>
        ))}
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm({ ...form, ingredients: [...form.ingredients, { ingredientId: '', quantity: '' }] })}>+ Ingredient</button>

        <h3>Steps</h3>
        {errors.instructions && <p className="field-error">{errors.instructions}</p>}
        {form.instructions.map((s, i) => (
          <div className="row gap ing-row" key={i}>
            <span className="step-num">{i + 1}</span>
            <input aria-label={'Step ' + (i + 1)} value={s} onChange={(e) => setForm({ ...form, instructions: form.instructions.map((x, j) => (j === i ? e.target.value : x)) })} />
            <button type="button" className="icon-btn" aria-label="Remove step" onClick={() => setForm({ ...form, instructions: form.instructions.filter((_, j) => j !== i) })}>✕</button>
          </div>
        ))}
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm({ ...form, instructions: [...form.instructions, ''] })}>+ Step</button>

        <label className="check"><input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} /> Published (used in plans)</label>
        <div className="row between"><Link to="/admin/recipes" className="btn btn-ghost">Cancel</Link><button className="btn btn-primary">Save recipe</button></div>
      </form>
    </div>
  );
}
