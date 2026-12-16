import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Spinner, ErrorBox, EmptyState, Metric, Chips, Tag } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';
import { jd } from '../../utils/format.js';
import StoreBanner from './StoreBanner.jsx';

const CATEGORIES = ['Dairy & eggs', 'Frozen', 'Grains & bread', 'Meat & poultry', 'Pantry', 'Spices', 'Vegetables & fruit'];

export default function Inventory() {
  const { store } = useAuth();
  const notify = useToast();
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [stock, setStock] = useState('all');
  const [sort, setSort] = useState('name');
  const [editing, setEditing] = useState(null); // { id, price, stock }
  const params = new URLSearchParams({ stock, sort });
  if (search) params.set('q', search);
  if (category) params.set('category', category);
  const { data, error, loading, reload } = useApi('/my-store/products?' + params);

  const saveInline = async () => {
    const price = Number(editing.price);
    const st = Number(editing.stock);
    if (!(price >= 0.01) || !Number.isInteger(st) || st < 0) return notify('Price must be at least 0.01 and stock a whole number ≥ 0', 'error');
    try {
      await api('/my-store/products/' + editing.id, { method: 'PATCH', body: { price, stock: st } });
      notify('Product updated');
      setEditing(null);
      reload();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const remove = async (p) => {
    if (!window.confirm('Delete ' + p.name + '?')) return;
    try {
      await api('/my-store/products/' + p.id, { method: 'DELETE' });
      notify('Product deleted');
      reload();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const s = data?.summary;
  return (
    <div className="container page-pad">
      <StoreBanner />
      <div className="page-head">
        <div>
          <h1>Inventory</h1>
          <p className="muted">{store?.name} · {store?.branch} · prices in JOD update shoppers&apos; plans immediately</p>
        </div>
        <Link to="/store/products/new" className="btn btn-primary">+ Add product</Link>
      </div>
      {s && (
        <div className="grid-4 metrics">
          <Metric label="Products" value={s.total} />
          <Metric label="Low stock" value={s.lowStock} sub="10 or fewer" />
          <Metric label="Out of stock" value={s.outOfStock} sub="hidden from plans" />
          <Metric label="Stock value" value={jd(s.stockValue)} />
        </div>
      )}
      <div className="toolbar row wrap gap">
        <form className="row gap grow" onSubmit={(e) => { e.preventDefault(); setSearch(q.trim()); }}>
          <input aria-label="Search products" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn btn-ghost">Search</button>
        </form>
        <select aria-label="Category" className="select-sm" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select aria-label="Sort" className="select-sm" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="name">Sort: name</option><option value="price">Sort: price</option><option value="stock">Sort: stock</option><option value="updated">Sort: recently updated</option>
        </select>
      </div>
      <Chips options={[{ value: 'all', label: 'All' }, { value: 'low', label: 'Low stock' }, { value: 'out', label: 'Out of stock' }]} value={stock} onChange={setStock} />
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <Spinner /> : data.products.length === 0 ? (
        <EmptyState title="No products here" text={search || category || stock !== 'all' ? 'Try clearing the filters.' : 'Add your first product so shoppers can plan with your prices.'} action={<Link to="/store/products/new" className="btn btn-primary">Add product</Link>} />
      ) : (
        <div className="card table-wrap">
          <table className="table">
            <thead><tr><th>Product</th><th>Category</th><th>Pack</th><th className="num">Price</th><th className="num">Stock</th><th>Status</th><th className="num">Actions</th></tr></thead>
            <tbody>
              {data.products.map((p) => {
                const isEd = editing?.id === p.id;
                return (
                  <tr key={p.id} className={!p.isActive ? 'dim' : ''}>
                    <td><strong>{p.name}</strong>{p.ingredientName && <span className="muted small block">matches {p.ingredientName}</span>}</td>
                    <td>{p.category}</td>
                    <td>{p.packLabel}</td>
                    <td className="num">{isEd ? <input className="inline-input" type="number" step="0.05" value={editing.price} onChange={(e) => setEditing({ ...editing, price: e.target.value })} aria-label="Price" /> : jd(p.price)}</td>
                    <td className="num">{isEd ? <input className="inline-input" type="number" value={editing.stock} onChange={(e) => setEditing({ ...editing, stock: e.target.value })} aria-label="Stock" /> : p.stock}</td>
                    <td>{!p.isActive ? <Tag>Hidden</Tag> : p.stock === 0 ? <Tag tone="warn">Out</Tag> : p.stock <= 10 ? <Tag tone="warn">Low</Tag> : <Tag tone="good">In stock</Tag>}</td>
                    <td className="num nowrap">
                      {isEd ? (
                        <><button className="link-btn" onClick={saveInline}>Save</button> · <button className="link-btn" onClick={() => setEditing(null)}>Cancel</button></>
                      ) : (
                        <><button className="link-btn" onClick={() => setEditing({ id: p.id, price: p.price, stock: p.stock })}>Quick edit</button> · <Link to={'/store/products/' + p.id}>Edit</Link> · <button className="link-btn danger" onClick={() => remove(p)}>Delete</button></>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
