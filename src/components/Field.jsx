export default function Field({ label, error, helper, id: customId, ...props }) {
  const id = customId || `field-${props.name}`;
  const describedBy = error ? `${id}-error` : helper ? `${id}-helper` : undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-invalid={Boolean(error)}
        aria-describedby={describedBy} {...props} />
      {helper && !error && <small className="field-helper" id={`${id}-helper`}>{helper}</small>}
      {error && <small className="field-error" id={`${id}-error`}>{error}</small>}
    </div>
  );
}
