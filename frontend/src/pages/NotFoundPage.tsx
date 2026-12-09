import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="empty-state">
      <h1>Page not found</h1>
      <p>
        <Link to="/products">Go to products</Link>
      </p>
    </div>
  );
}
