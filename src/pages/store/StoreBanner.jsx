import { useAuth } from '../../context/AuthContext.jsx';

// Shows a notice when the admin has not approved (or has suspended) this store.
export default function StoreBanner() {
  const { store } = useAuth();
  if (!store || store.status === 'active') return null;
  return (
    <div className="alert alert-warn">
      {store.status === 'pending'
        ? 'Your store is waiting for EatEase approval. You can add products now; shoppers will see them once approved.'
        : 'Your store is suspended. Shoppers cannot plan with your products. Contact EatEase support.'}
    </div>
  );
}
