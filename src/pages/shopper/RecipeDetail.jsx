import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Spinner, ErrorBox, Tag } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';
import { jd, cap } from '../../utils/format.js';

export default function RecipeDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const notify = useToast();
  const qs = new URLSearchParams();
  if (params.get('supermarketId')) qs.set('supermarketId', params.get('supermarketId'));
  if (params.get('servings')) qs.set('servings', params.get('servings'));
  const { data, error, loading, reload, setData } = useApi('/recipes/' + id + (qs.toString() ? '?' + qs : ''));
  const r = data?.recipe;
  const planId = params.get('plan');

  const toggleFav = async () => {
    try {
      await api('/favorites/' + r.id, { method: r.isFavorite ? 'DELETE' : 'POST' });
      setData({ recipe: { ...r, isFavorite: !r.isFavorite } });
      notify(r.isFavorite ? 'Removed from saved recipes' : 'Recipe saved');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  if (loading) return <Spinner />;
  if (error) return <div className="container page-pad"><ErrorBox error={error} onRetry={reload} /></div>;

  return (
    <div className="container page-pad recipe">
      <p className="crumbs">{planId ? <Link to={'/plans/' + planId}>Meal plan</Link> : <Link to={user.role === 'admin' ? '/admin/recipes' : '/discover'}>Recipes</Link>} / {r.title}</p>
      <div className="recipe-top">
        <div className="recipe-photo" style={r.imageUrl ? { backgroundImage: 'url(' + r.imageUrl + ')' } : undefined}>{!r.imageUrl && <span>{r.title[0]}</span>}</div>
        <div className="recipe-info">
          <h1>{r.title}</h1>
          <p className="muted">{r.description}</p>
          <div className="chips">
            <Tag tone="dark">{r.mealType === 'main' ? 'Lunch / dinner' : 'Breakfast'}</Tag>
            <Tag>{r.prepMinutes} min</Tag>
            <Tag>Serves {r.servings}</Tag>
            <Tag>{r.cuisine}</Tag>
            <Tag tone={r.diet === 'meat' ? 'default' : 'good'}>{r.diet === 'meat' ? 'Halal' : cap(r.diet)}</Tag>
            {r.allergens.map((a) => <Tag key={a} tone="warn">Contains {a}</Tag>)}
            {r.source !== 'eatease' && <Tag>From {r.source}</Tag>}
          </div>
          {r.cost !== null && (
            <div className="recipe-cost card">
              <span className="muted small">Cost for {r.servings} servings</span>
              <strong>{jd(r.cost)}</strong>
              <span className="muted small">{planId ? 'Shelf prices before your plan\'s smart substitutions' : 'Shelf prices at your supermarket, updated by the store'}</span>
            </div>
          )}
          <div className="row gap">
            {user.role === 'shopper' && <button className="btn btn-ghost" onClick={toggleFav}>{r.isFavorite ? '★ Saved' : '☆ Save recipe'}</button>}
            {planId && <Link className="btn btn-primary" to={'/plans/' + planId}>Back to plan</Link>}
          </div>
        </div>
      </div>
      <div className="grid-2 recipe-body">
        <section className="card">
          <h2>Ingredients</h2>
          <table className="table">
            <thead><tr><th>Ingredient</th><th>Qty</th><th className="num">Price</th></tr></thead>
            <tbody>
              {r.ingredients.map((i) => (
                <tr key={i.ingredientId}>
                  <td>{i.name}{i.product && <span className="muted small block">{i.product.name}</span>}</td>
                  <td>{i.quantity} {i.unit}</td>
                  <td className="num">{i.cost === null ? '–' : jd(i.cost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="card">
          <h2>Steps</h2>
          <ol className="steps">{r.instructions.map((s, i) => <li key={i}><span>{i + 1}</span><p>{s}</p></li>)}</ol>
        </section>
      </div>
    </div>
  );
}
