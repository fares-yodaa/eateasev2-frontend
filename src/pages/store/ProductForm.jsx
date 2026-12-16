import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api/client.js';
import { Field, Spinner, ErrorBox } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';

const EMPTY = { name: '', brand: '', category: 'Pantry', ingredientId: '', packLabel: '', packQty: '', price: '', stock: '', isActive: true };
const CATEGORIES = ['Dairy & eggs', 'Frozen', 'Grains & bread', 'Meat & poultry', 'Pantry', 'Spices', 'Vegetables & fruit'];

export default function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useToast();
  const [form, setForm] = useState(EMPTY);
  const [ingredients, setIngredients] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const jobs = [api('/ingredients')];
    if (id) jobs.push(api('/my-store/products/' + id));
    Promise.all(jobs)
      .then(([ing, prod]) => {
        setIngredients(ing.ingredients);
        if (prod) setForm({ ...EMPTY, ...prod.product, brand: prod.product.brand || '', ingredientId: prod.product.ingredientId || '' });
      })
      .catch(setLoadError)
      .finally(() => setLoading(false));
  }, [id]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const ing = ingredients.find((i) => i.id === Number(form.ingredientId));

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Name is too short';
    if (!form.packLabel.trim()) e.packLabel = 'e.g. 1 kg, 500 g, 1 L';
    if (!(Number(form.packQty) > 0)) e.packQty = 'Pack size must be more than 0';
    if (!(Number(form.price) >= 0.01)) e.price = 'Price must be at least JD 0.01';
    if (form.stock === '' || !Number.isInteger(Number(form.stock)) || Number(form.stock) < 0) e.stock = 'Stock must be a whole number ≥ 0';
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    const body = { ...form, ingredientId: form.ingredientId ? Number(form.ingredientId) : null, packQty: Number(form.packQty), price: Number(form.price), stock: Number(form.stock) };
    try {
      await api(id ? '/my-store/products/' + id : '/my-store/products', { method: id ? 'PUT' : 'POST', body });
      notify(id ? 'Product saved' : 'Product added');
      navigate('/store/inventory');
    } catch (err) {
      setErrors(err.fieldErrors());
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;
  if (loadError) return <div className="container page-pad"><ErrorBox error={loadError} /></div>;

  return (
    <div className="container narrow page-pad">
      <p className="crumbs"><Link to="/store/inventory">Inventory</Link> / {id ? 'Edit product' : 'Add product'}</p>
      <form className="card form-card" onSubmit={submit} noValidate>
        <h1>{id ? 'Edit product' : 'Add a product'}</h1>
        <p className="muted">Link it to an EatEase ingredient so the planner can use it in recipes.</p>
        <div className="grid-2">
          <Field label="Product name" htmlFor="name" error={errors.name}><input id="name" value={form.name} onChange={set('name')} placeholder="Egyptian rice 1 kg" /></Field>
          <Field label="Brand (optional)" htmlFor="brand"><input id="brand" value={form.brand} onChange={set('brand')} /></Field>
          <Field label="Category" htmlFor="cat"><select id="cat" value={form.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Matches ingredient" htmlFor="ing" hint={ing ? 'Pack size is measured in ' + ing.baseUnit : 'Not linked: shoppers can see it but plans won\'t use it'}>
            <select id="ing" value={form.ingredientId} onChange={set('ingredientId')}>
              <option value="">— none —</option>
              {ingredients.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
          </Field>
          <Field label="Pack label" htmlFor="pl" error={errors.packLabel}><input id="pl" value={form.packLabel} onChange={set('packLabel')} placeholder="1 kg" /></Field>
          <Field label={'Pack size' + (ing ? ' (' + ing.baseUnit + ')' : '')} htmlFor="pq" error={errors.packQty}><input id="pq" type="number" value={form.packQty} onChange={set('packQty')} placeholder="1000" /></Field>
          <Field label="Price (JOD)" htmlFor="pr" error={errors.price}><input id="pr" type="number" step="0.05" value={form.price} onChange={set('price')} placeholder="1.05" /></Field>
          <Field label="Stock" htmlFor="st" error={errors.stock}><input id="st" type="number" value={form.stock} onChange={set('stock')} placeholder="50" /></Field>
        </div>
        <label className="check"><input type="checkbox" checked={form.isActive} onChange={set('isActive')} /> Visible to shoppers</label>
        <div className="row between">
          <Link to="/store/inventory" className="btn btn-ghost">Cancel</Link>
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : id ? 'Save product' : 'Add product'}</button>
        </div>
      </form>
    </div>
  );
}
