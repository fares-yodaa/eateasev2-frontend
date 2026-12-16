import { Link, Navigate } from 'react-router-dom';
import { useAuth, homeFor } from '../context/AuthContext.jsx';

const STEPS = [
  ['1', 'Set your budget', 'Pick a weekly amount in JOD and the supermarket you shop at.'],
  ['2', 'Answer 8 questions', 'Household size, allergies, diet, cooking time and more.'],
  ['3', 'Cook and shop', 'Get 7 days of meals and a priced shopping list that fits.'],
];

export default function Landing() {
  const { user } = useAuth();
  if (user) return <Navigate to={homeFor(user.role)} replace />;
  return (
    <div className="landing">
      <section className="hero container">
        <div className="hero-copy">
          <span className="eyebrow">Budget-first meal planning for Jordan</span>
          <h1>Cook more.<br />Spend less.</h1>
          <p className="lead">Tell EatEase your budget and supermarket. We plan a week of meals your household will eat and a shopping list priced from real shelf prices, under your limit.</p>
          <div className="row gap">
            <Link to="/register" className="btn btn-primary btn-lg">Plan my week</Link>
            <Link to="/login" className="btn btn-ghost btn-lg">I have an account</Link>
          </div>
          <p className="muted small">Carrefour · Cozmo · Safeway · Sameh Mall</p>
        </div>
        <div className="hero-card card" aria-hidden="true">
          <div className="row between"><strong>Your 7-day meal plan</strong><span className="tag tag-good">Under budget</span></div>
          <div className="hero-total">JD 32.40 <span className="muted">of JD 35</span></div>
          <div className="budget-bar"><div className="budget-fill" style={{ width: '92%' }} /></div>
          {[['Monday', 'Maqluba', '6.80'], ['Tuesday', 'Mujaddara with salad', '3.10'], ['Wednesday', 'Chicken shawarma bowls', '5.90'], ['Thursday', 'Lentil soup', '2.40']].map(([d, m, p]) => (
            <div className="hero-row" key={d}><span className="muted">{d}</span><span>{m}</span><span>JD {p}</span></div>
          ))}
        </div>
      </section>

      <section id="how" className="band">
        <div className="container">
          <h2 className="center">How it works</h2>
          <div className="grid-3">
            {STEPS.map(([n, t, d]) => (
              <div className="card step" key={n}>
                <span className="step-n">{n}</span>
                <h3>{t}</h3>
                <p className="muted">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container">
        <h2 className="center">Pricing</h2>
        <div className="grid-2 narrow">
          <div className="card price-card">
            <h3>Shoppers</h3>
            <div className="price">Free</div>
            <ul className="ticks"><li>Unlimited plans</li><li>Meal swaps and smart substitutions</li><li>PDF shopping lists</li></ul>
            <Link to="/register" className="btn btn-ghost">Create account</Link>
          </div>
          <div className="card price-card price-dark">
            <h3>Supermarkets</h3>
            <div className="price">Partner</div>
            <ul className="ticks"><li>Manage products, prices and stock</li><li>See which products shoppers plan</li><li>Reach budget-minded households</li></ul>
            <Link to="/register?role=supermarket" className="btn btn-light">Register a store</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
