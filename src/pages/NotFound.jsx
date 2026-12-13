import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="status-box status-empty">
      <h1>404: page not found</h1>
      <Link className="btn-link" to="/">Go home</Link>
    </div>
  );
}
