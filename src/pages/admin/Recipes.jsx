import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { Spinner, ErrorBox, Tag, Modal, Chips } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';
import { cap } from '../../utils/format.js';

export default function Recipes() {
  const notify = useToast();
  const navigate = useNavigate();
  const [type, setType] = useState('');
  const { data, error, loading, reload } = useApi('/recipes?includeDrafts=true' + (type ? '&mealType=' + type : ''));
  const [importOpen, setImportOpen] = useState(false);
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const [busy, setBusy] = useState(false);

  const togglePublish = async (r) => {
    try {
      await api('/recipes/' + r.id, { method: 'PATCH', body: { isPublished: !r.isPublished } });
      notify(r.isPublished ? 'Recipe unpublished' : 'Recipe published');
      reload();
    } catch (err) {
      notify(err.message, 'error'); // 409 when an imported draft still has unmatched ingredients
    }
  };
  const remove = async (r) => {
    if (!window.confirm('Delete ' + r.title + '?')) return;
    try {
      await api('/recipes/' + r.id, { method: 'DELETE' });
      notify('Recipe deleted');
      reload();
    } catch (err) {
      notify(err.message, 'error'); // 409 when used in plans
    }
  };
  const search = async (e) => {
    e.preventDefault();
    if (q.trim().length < 2) return;
    setBusy(true);
    try { setResults(await api('/external/meals/search?q=' + encodeURIComponent(q.trim()))); } catch (err) { notify(err.message, 'error'); } finally { setBusy(false); }
  };
  const importMeal = async (m) => {
    setBusy(true);
    try {
      const res = await api('/recipes/import/' + m.externalId, { method: 'POST' });
      notify('Imported as draft · ' + res.matched.length + ' ingredients matched' + (res.unmatched.length ? ', ' + res.unmatched.length + ' not in catalogue' : ''));
      navigate('/admin/recipes/' + res.id);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container page-pad">
      <div className="page-head">
        <div><h1>Recipe catalogue</h1><p className="muted">{data ? data.recipes.length + ' recipes · only published recipes are used in plans' : ''}</p></div>
        <div className="row gap">
          <button className="btn btn-ghost" onClick={() => setImportOpen(true)}>Import from TheMealDB</button>
          <Link to="/admin/recipes/new" className="btn btn-primary">+ New recipe</Link>
        </div>
      </div>
      <Chips options={[{ value: '', label: 'All' }, { value: 'breakfast', label: 'Breakfast' }, { value: 'main', label: 'Lunch / dinner' }]} value={type} onChange={setType} />
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <Spinner /> : (
        <div className="card table-wrap">
          <table className="table">
            <thead><tr><th>Recipe</th><th>Type</th><th>Diet</th><th className="num">Time</th><th className="num">Used</th><th>Status</th><th className="num">Actions</th></tr></thead>
            <tbody>
              {data.recipes.map((r) => (
                <tr key={r.id} className={!r.isPublished ? 'dim' : ''}>
                  <td><Link to={'/recipes/' + r.id}><strong>{r.title}</strong></Link><span className="muted small block">{r.cuisine} · {r.ingredientCount} ingredients{r.source !== 'eatease' ? ' · ' + r.source : ''}</span></td>
                  <td>{r.mealType === 'main' ? 'Lunch / dinner' : 'Breakfast'}</td>
                  <td>{r.diet === 'meat' ? 'Meat' : cap(r.diet)}{r.allergens.length ? <span className="muted small block">{r.allergens.join(', ')}</span> : null}</td>
                  <td className="num">{r.prepMinutes} min</td>
                  <td className="num">{r.timesPlanned}</td>
                  <td>{r.isPublished ? <Tag tone="good">Published</Tag> : <Tag tone="warn">Draft</Tag>}</td>
                  <td className="num nowrap">
                    <Link to={'/admin/recipes/' + r.id}>Edit</Link> · <button className="link-btn" onClick={() => togglePublish(r)}>{r.isPublished ? 'Unpublish' : 'Publish'}</button> · <button className="link-btn danger" onClick={() => remove(r)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {importOpen && (
        <Modal title="Import from TheMealDB" onClose={() => setImportOpen(false)} wide>
          <form className="row gap" onSubmit={search}>
            <input placeholder="Search TheMealDB e.g. lentil" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search TheMealDB" />
            <button className="btn btn-primary" disabled={busy}>Search</button>
          </form>
          {results?.fallback && <div className="alert alert-warn">TheMealDB is unavailable right now.</div>}
          <ul className="swap-list">
            {(results?.meals || []).filter((m) => m.externalId).map((m) => (
              <li key={m.externalId}>
                <div className="row gap"><img src={m.imageUrl + '/small'} alt="" className="thumb" /><div><strong>{m.title}</strong><span className="muted small block">{m.area} · {m.category} · {m.ingredients.length} ingredients</span></div></div>
                <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => importMeal(m)}>Import</button>
              </li>
            ))}
          </ul>
          <p className="muted small">Imported recipes start as drafts. Ingredients are matched to the EatEase catalogue; check quantities, then publish.</p>
        </Modal>
      )}
    </div>
  );
}
