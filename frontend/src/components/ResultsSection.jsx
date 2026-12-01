export default function ResultsSection({ title, count, countId, error, filters, children }) {
  return (
    <section className="results-section" aria-labelledby={`${countId}-title`}>
      <div className="results-heading">
        <h1 id={`${countId}-title`}>{title}</h1>
        <p className="results-count" id={countId} role="status">{count}</p>
      </div>
      {filters}
      {error && <p className="error-message" role="alert">{error}</p>}
      {children}
    </section>
  );
}
