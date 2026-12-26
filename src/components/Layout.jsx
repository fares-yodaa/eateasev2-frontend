import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth, homeFor } from '../context/AuthContext.jsx';
import { Logo } from './ui.jsx';

const NAV = {
  shopper: [['/plans/new', 'New plan'], ['/plans', 'My plans'], ['/kitchen', 'My kitchen'], ['/spending', 'Spending'], ['/discover', 'Discover'], ['/profile', 'Profile']],
  supermarket: [['/store/inventory', 'Inventory'], ['/store/products/new', 'Add product'], ['/store/insights', 'Insights'], ['/store/profile', 'Store profile']],
  admin: [['/admin', 'Dashboard'], ['/admin/supermarkets', 'Supermarkets'], ['/admin/users', 'Users'], ['/admin/recipes', 'Recipes']],
};

export function Header() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const links = user ? NAV[user.role] : [];
  const signOut = () => {
    logout();
    navigate('/login');
  };
  return (
    <header className="header">
      <div className="header-inner">
        <Logo to={user ? homeFor(user.role) : '/'} />
        <button className="icon-btn menu-btn" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>☰</button>
        <nav className={'nav' + (open ? ' nav-open' : '')} onClick={() => setOpen(false)}>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end>{label}</NavLink>
          ))}
          {user ? (
            <>
              <span className="nav-user" title={user.email}>{user.fullName.split(' ')[0]} · {user.role}</span>
              <button className="btn btn-ghost btn-sm" onClick={signOut}>Sign out</button>
            </>
          ) : (
            <>
              <a href="/#how">How it works</a>
              <NavLink to="/login">Sign in</NavLink>
              <NavLink to="/register" className="btn btn-primary btn-sm">Get started</NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export default function Layout() {
  return (
    <div className="app">
      <Header />
      <main className="main">
        <Outlet />
      </main>
      <footer className="footer">
        <span>© 2026 EatEase · Amman, Jordan</span>
        <span>Prices from partner supermarkets in JOD · Recipe ideas by TheMealDB</span>
      </footer>
    </div>
  );
}
