export default function DataTable({ columns, bodyId, label, message, children }) {
  return (
    <div className="table-container data-table" role="region" aria-label={label} tabIndex={0}>
      <table>
        <thead>
          <tr>
            {columns.map(column => <th key={column} scope="col">{column}</th>)}
          </tr>
        </thead>
        <tbody id={bodyId}>
          {message ? <tr><td className="table-message" colSpan={columns.length}>{message}</td></tr> : children}
        </tbody>
      </table>
    </div>
  );
}
