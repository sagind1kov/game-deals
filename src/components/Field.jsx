export default function Field({ label, error, id: customId, ...props }) {
  const id = customId || `field-${props.name}`;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined} {...props} />
      {error && <small id={`${id}-error`}>{error}</small>}
    </div>
  );
}
