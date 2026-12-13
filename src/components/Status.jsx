export default function Status({ loading, error, empty, onRetry, children }) {
  if (loading) {
    return (
      <div className="status-box status-loading">
        <div className="status-pulse" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <p role="status">Loading…</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="status-box status-error" role="alert">
        <p>Could not load data: {error}</p>
        <button className="cta" onClick={onRetry}>Try again</button>
      </div>
    );
  }
  if (empty) {
    return (
      <div className="status-box status-empty">
        <p role="status">{empty}</p>
      </div>
    );
  }
  return children;
}
