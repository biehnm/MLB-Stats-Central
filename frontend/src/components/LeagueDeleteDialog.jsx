import { useEffect, useRef, useState } from 'react';

export default function LeagueDeleteDialog({ entry, kind, onDelete, onCancel }) {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
    cancelRef.current.focus();
  }, []);

  function cancel() {
    if (deleting) return;
    dialogRef.current.close();
    onCancel();
  }

  async function confirm() {
    setError('');
    setDeleting(true);
    try {
      await onDelete();
    } catch (error) {
      setError(error.message);
      setDeleting(false);
    }
  }

  return (
    <dialog
      className="league-delete-dialog"
      ref={dialogRef}
      aria-labelledby="league-delete-title"
      aria-describedby="league-delete-description"
      onCancel={event => {
        event.preventDefault();
        cancel();
      }}
    >
      <h2 id="league-delete-title">Delete {entry.name}?</h2>
      <p id="league-delete-description">
        {kind === 'team'
          ? 'This permanently deletes the team, its players, and every game involving it, including saved scores.'
          : 'This permanently removes the player from your league and their team’s roster.'}
      </p>
      {error && <p className="error-message" role="alert">{error}</p>}
      <div className="league-form-actions">
        <button className="league-button" type="button" ref={cancelRef} disabled={deleting} onClick={cancel}>Cancel</button>
        <button className="league-button league-danger-button" type="button" disabled={deleting} onClick={confirm}>
          {deleting ? 'Deleting…' : `Delete ${kind}`}
        </button>
      </div>
    </dialog>
  );
}
