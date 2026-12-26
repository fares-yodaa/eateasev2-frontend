# EatEase web app (V2)

React front end for **EatEase**, a budget-first meal planner for Jordan. Shoppers set a budget and supermarket, answer 8 questions and get a week of meals and a priced shopping list under budget. Supermarkets manage their products and prices; admins manage users, stores and recipes.

> Version 2 of the Special Topics in CS 1 project, built with AI-assisted ("vibe") coding as the brief allows for V2. Needs the EatEase API running (see the backend repository).

## Tech stack

- React 19 + Vite
- React Router (nested routes, role-protected route groups)
- Context API for auth (JWT stored in localStorage, verified with `GET /api/auth/me` on load)
- Plain `fetch` wrapper (`src/api/client.js`) with JSON error handling
- Hand-written responsive CSS matching the Figma wireframes (monochrome, pill chips, cards), print stylesheet
- Vitest for helper tests

## Setup

```bash
npm install
cp .env.example .env     # leave VITE_API_URL empty for local dev
npm run dev              # http://localhost:5173 (proxies /api to http://localhost:5000)
npm run build            # production build in dist/
npm test
```

In production set `VITE_API_URL` to the deployed API origin (for example `https://eatease-api.vercel.app`) and add the front-end URL to the API's `CORS_ORIGIN`.

Demo accounts (password `Password123!`): `lina@example.com` (shopper), `manager@carrefour.jo` (supermarket), `admin@eatease.jo` (admin). The sign-in page has one-click buttons for the shopper and supermarket accounts.

## Features

**Shopper**
- 3-step plan wizard: budget + plan length + supermarket → 8 household questions → generate
- Budget-too-low screen with one-click fixes (use the minimum budget, fewer meals, change store)
- Plan page: totals, per-person-per-day cost, budget bar, smart savings applied, meals by day, leftovers
- Meal swap modal with cheaper alternatives and the new total for each
- My kitchen: food at home is used first in new plans and left off the shopping list, with the money it saved shown on the plan
- Spending dashboard: planned cost against budget per week, by food category and by supermarket
- Compare supermarkets: the same meals priced at every store, cheapest first, with a button to move the plan
- Shopping list grouped by aisle with check-off, print and PDF download
- Saved plans history with filters, archive / restore, regenerate, delete
- Recipe detail priced at your supermarket, save to favourites
- Discover page with TheMealDB recipes (search, random, details) and fallback message
- Profile & preferences (household, diet, store, budget, account, password, delete account)

**Supermarket**
- Inventory table with search, category, stock filters, sorting and summary metrics
- Inline quick edit of price and stock, full add / edit product form, delete
- Store profile and pending / suspended banner
- Shopper insights (plans and most-planned products)

**Admin**
- Analytics dashboard: users, stores, plans, money kept under budget, plans per week chart, top recipes, budget bands, plans per store, pending approvals, recent activity, CSV export
- Manage supermarkets (approve, suspend, add, delete), users (role, deactivate, delete) and recipes (CRUD, publish, import from TheMealDB)

**Everywhere**
- Client-side validation mirroring the server rules, server field errors shown next to inputs
- Loading, empty and error states, toasts, 404 page, auto sign-out on expired tokens
- Responsive layout down to 320 px with a mobile menu

## Pages and routes

| Route | Role | Page |
| --- | --- | --- |
| / | public | Landing |
| /login, /register | public | Sign in / create account |
| /plans/new | shopper | Plan wizard |
| /plans | shopper | Saved plans |
| /plans/:id | shopper | Meal plan + shopping list |
| /recipes/:id | shopper, admin | Recipe detail |
| /kitchen | shopper | My kitchen |
| /spending | shopper | Spending dashboard |
| /discover | shopper | TheMealDB recipes |
| /profile | shopper | Profile & preferences |
| /store/inventory, /store/products/new, /store/products/:id, /store/insights, /store/profile | supermarket | Store portal |
| /admin, /admin/supermarkets, /admin/users, /admin/recipes, /admin/recipes/new, /admin/recipes/:id | admin | Admin portal |

## Structure

```
src/
  api/client.js          fetch wrapper, ApiError, token storage, PDF download
  context/AuthContext    login / register / logout / verify
  hooks/useApi.js        GET + loading/error state
  components/            Layout (header/nav), ProtectedRoute, Toast, ui (Field, Chips, Modal, charts…)
  pages/                 Landing, Login, Register, NotFound
  pages/shopper/         NewPlan, PlanView, SavedPlans, Kitchen, CompareStores, Spending, RecipeDetail, Discover, Profile
  pages/store/           Inventory, ProductForm, StoreProfile, Insights
  pages/admin/           Dashboard, Supermarkets, Users, Recipes, RecipeForm
  utils/format.js        JOD formatting, dates, validation helpers
```
