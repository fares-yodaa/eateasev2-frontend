import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import NotFound from './pages/NotFound.jsx';
import NewPlan from './pages/shopper/NewPlan.jsx';
import PlanView from './pages/shopper/PlanView.jsx';
import SavedPlans from './pages/shopper/SavedPlans.jsx';
import RecipeDetail from './pages/shopper/RecipeDetail.jsx';
import Discover from './pages/shopper/Discover.jsx';
import Kitchen from './pages/shopper/Kitchen.jsx';
import Spending from './pages/shopper/Spending.jsx';
import Profile from './pages/shopper/Profile.jsx';
import Inventory from './pages/store/Inventory.jsx';
import ProductForm from './pages/store/ProductForm.jsx';
import StoreProfile from './pages/store/StoreProfile.jsx';
import Insights from './pages/store/Insights.jsx';
import Dashboard from './pages/admin/Dashboard.jsx';
import AdminSupermarkets from './pages/admin/Supermarkets.jsx';
import AdminUsers from './pages/admin/Users.jsx';
import AdminRecipes from './pages/admin/Recipes.jsx';
import RecipeForm from './pages/admin/RecipeForm.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<ProtectedRoute roles={['shopper']} />}>
          <Route path="/plans/new" element={<NewPlan />} />
          <Route path="/plans" element={<SavedPlans />} />
          <Route path="/plans/:id" element={<PlanView />} />
          <Route path="/kitchen" element={<Kitchen />} />
          <Route path="/spending" element={<Spending />} />
          <Route path="/discover" element={<Discover />} />
          <Route path="/profile" element={<Profile />} />
        </Route>

        <Route element={<ProtectedRoute roles={['shopper', 'admin']} />}>
          <Route path="/recipes/:id" element={<RecipeDetail />} />
        </Route>

        <Route element={<ProtectedRoute roles={['supermarket']} />}>
          <Route path="/store/inventory" element={<Inventory />} />
          <Route path="/store/products/new" element={<ProductForm />} />
          <Route path="/store/products/:id" element={<ProductForm />} />
          <Route path="/store/profile" element={<StoreProfile />} />
          <Route path="/store/insights" element={<Insights />} />
        </Route>

        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route path="/admin" element={<Dashboard />} />
          <Route path="/admin/supermarkets" element={<AdminSupermarkets />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/recipes" element={<AdminRecipes />} />
          <Route path="/admin/recipes/new" element={<RecipeForm />} />
          <Route path="/admin/recipes/:id" element={<RecipeForm />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
