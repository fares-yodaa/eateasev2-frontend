import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api/client.js';
import { Spinner, ErrorBox, EmptyState, Modal, Tag } from '../../components/ui.jsx';
import { useApi } from '../../hooks/useApi.js';

// Recipe inspiration from TheMealDB (third-party API, proxied by our backend) + the user's saved recipes.
export default function Discover() {
  const [q, setQ] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(null);
  const favs = useApi('/favorites');
  const navigate = useNavigate();

  const load = async (term) => {
    setLoading(true);
    setError(null);
    try {
      setResult(await api(term ? '/external/meals/search?q=' + encodeURIComponent(term) : '/external/meals/random'));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(''); }, []);

  const submit = (e) => {
    e.preventDefault();
    if (q.trim().length < 2) return setError(new Error('Type at least 2 letters to search'));
    load(q.trim());
  };

  const openMeal = async (m) => {
    if (m.source === 'eatease') return navigate('/recipes/' + m.localId);
    if (m.ingredients.length) return setOpen(m);
    try {
      setOpen((await api('/external/meals/' + m.externalId)).meal);
    } catch (err) {
      setError(err);
    }
  };

  return (
    <div className="container page-pad">
      <div className="page-head">
        <div>
          <h1>Discover recipes</h1>
          <p className="muted">Ideas from around the world via TheMealDB. Your weekly plan uses EatEase recipes priced at your supermarket.</p>
        </div>
      </div>
      {favs.data?.favorites?.length > 0 && (
        <section className="saved-strip">
          <h3>Your saved recipes</h3>
          <div className="chips">{favs.data.favorites.map((f) => <Link key={f.id} to={'/recipes/' + f.id} className="chip">★ {f.title}</Link>)}</div>
        </section>
      )}
      <form className="row gap search" onSubmit={submit}>
        <input aria-label="Search recipes" placeholder="Search e.g. lentil, chicken, rice" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn btn-primary">Search</button>
        <button type="button" className="btn btn-ghost" onClick={() => { setQ(''); load(''); }}>Surprise me</button>
      </form>
      <ErrorBox error={error} />
      {result?.fallback && <div className="alert alert-info">The recipe service is unavailable right now, showing EatEase recipes instead.</div>}
      {loading ? <Spinner label="Fetching recipes…" /> : result?.meals.length === 0 ? <EmptyState title="No recipes found" text="Try another ingredient or dish name." /> : (
        <div className="grid-3">
          {result?.meals.map((m) => (
            <button key={(m.externalId || 'l') + m.title} className="card meal-card" onClick={() => openMeal(m)}>
              <div className="meal-card-img" style={m.imageUrl ? { backgroundImage: 'url(' + m.imageUrl + '/medium)' } : undefined} />
              <div className="meal-card-body">
                <strong>{m.title}</strong>
                <span className="muted small">{[m.area, m.category].filter(Boolean).join(' · ')}</span>
              </div>
            </button>
          ))}
        </div>
      )}
      <p className="muted small">Source: {result?.source === 'spoonacular' ? 'Spoonacular' : result?.source === 'eatease' ? 'EatEase catalogue' : 'TheMealDB'}</p>
      {open && (
        <Modal title={open.title} onClose={() => setOpen(null)} wide>
          <div className="grid-2">
            <img src={open.imageUrl} alt={open.title} className="modal-img" />
            <div>
              <div className="chips">{open.area && <Tag>{open.area}</Tag>}{open.category && <Tag>{open.category}</Tag>}</div>
              <h3>Ingredients</h3>
              <ul className="ing-list">{open.ingredients.map((i) => <li key={i.name}><span>{i.name}</span><span className="muted">{i.measure}</span></li>)}</ul>
            </div>
          </div>
          <h3>Method</h3>
          <ol className="method">{open.instructions.map((s, i) => <li key={i}>{s}</li>)}</ol>
          {open.youtube && <a href={open.youtube} target="_blank" rel="noreferrer">Watch on YouTube</a>}
        </Modal>
      )}
    </div>
  );
}
