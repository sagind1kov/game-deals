export default function Status({ loading, error, empty, onRetry, children }) {
  if (loading) return <p role="status">Loading…</p>;
  if (error) {
    return (
      <div role="alert">
        <p>Could not load data: {error}</p>
        <button onClick={onRetry}>Try again</button>
      </div>
    );
  }
  if (empty) return <p role="status">{empty}</p>;
  return children;
}
