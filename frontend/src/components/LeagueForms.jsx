import { useState } from 'react';

const positions = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH', 'SP', 'RP'];
const optionalNumber = value => value === '' ? null : Number(value);
const scoreValues = fields => ({
  homeScore: optionalNumber(fields.homeScore),
  awayScore: optionalNumber(fields.awayScore),
});

function LeagueForm({ title, submitLabel, onSave, onCancel, children }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    setError('');
    setSaving(true);
    try {
      await onSave(fields);
      form.reset();
    } catch (error) {
      setError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="league-form" onSubmit={submit}>
      <fieldset disabled={saving}>
        <legend>{title}</legend>
        <div className="league-fields">{children}</div>
        {error && <p className="error-message" role="alert">{error}</p>}
        <div className="league-form-actions">
          <button className="league-button primary-button" type="submit">{saving ? 'Saving…' : submitLabel}</button>
          {onCancel && <button className="league-button" type="button" onClick={onCancel}>Cancel</button>}
        </div>
      </fieldset>
    </form>
  );
}

function TeamSelect({ teams, name, label }) {
  return (
    <label className="filter-field">
      {label}
      <select name={name} required defaultValue="">
        <option value="" disabled>Choose a team</option>
        {teams.map(team => <option key={team.teamId} value={team.teamId}>{team.teamName}</option>)}
      </select>
    </label>
  );
}

function ScoreFields({ game, homeLabel = 'Home score', awayLabel = 'Away score' }) {
  return (
    <div className="league-field-pair">
      <label className="filter-field">
        {awayLabel}
        <input name="awayScore" type="number" min="0" max="999" defaultValue={game?.awayScore ?? ''} required={Boolean(game)} />
      </label>
      <label className="filter-field">
        {homeLabel}
        <input name="homeScore" type="number" min="0" max="999" defaultValue={game?.homeScore ?? ''} required={Boolean(game)} />
      </label>
    </div>
  );
}

export function CreateTeamForm({ onSave }) {
  return (
    <LeagueForm title="Add a team" submitLabel="Add team" onSave={onSave}>
      <label className="filter-field">
        Team name
        <input name="teamName" maxLength={100} required />
      </label>
      <div className="league-field-pair">
        <label className="filter-field">
          City
          <input name="city" maxLength={100} required />
        </label>
        <label className="filter-field">
          Abbreviation
          <input name="abbreviation" minLength={2} maxLength={3} pattern="[A-Za-z0-9]{2,3}" placeholder="2–3 characters" required />
        </label>
      </div>
    </LeagueForm>
  );
}

export function CreatePlayerForm({ teams, onSave }) {
  function save(fields) {
    return onSave({
      ...fields,
      teamId: Number(fields.teamId),
      position: fields.position || null,
      jerseyNumber: optionalNumber(fields.jerseyNumber),
    });
  }
  return (
    <LeagueForm title="Add a player" submitLabel="Add player" onSave={save}>
      <TeamSelect teams={teams} name="teamId" label="Team" />
      <div className="league-field-pair">
        <label className="filter-field">First name<input name="firstName" maxLength={75} required /></label>
        <label className="filter-field">Last name<input name="lastName" maxLength={75} required /></label>
      </div>
      <div className="league-field-pair">
        <label className="filter-field">
          Position
          <select name="position">
            <option value="">Unspecified</option>
            {positions.map(position => <option key={position}>{position}</option>)}
          </select>
        </label>
        <label className="filter-field">Jersey number<input name="jerseyNumber" type="number" min="0" max="99" /></label>
      </div>
    </LeagueForm>
  );
}

export function CreateGameForm({ teams, onSave }) {
  function save(fields) {
    return onSave({
      gameDate: fields.gameDate,
      homeTeamId: Number(fields.homeTeamId),
      awayTeamId: Number(fields.awayTeamId),
      ...scoreValues(fields),
    });
  }
  return (
    <LeagueForm title="Add a game" submitLabel="Add game" onSave={save}>
      <label className="filter-field">Game date<input name="gameDate" type="date" min="1000-01-01" max="9999-12-31" required /></label>
      <div className="league-field-pair">
        <TeamSelect teams={teams} name="awayTeamId" label="Away team" />
        <TeamSelect teams={teams} name="homeTeamId" label="Home team" />
      </div>
      <ScoreFields />
      <p className="league-note">Leave both scores blank to enter them later.</p>
    </LeagueForm>
  );
}

export function EditScoreForm({ game, home, away, onSave, onCancel }) {
  return (
    <LeagueForm title="Record score" submitLabel="Save score" onSave={fields => onSave(scoreValues(fields))} onCancel={onCancel}>
      <ScoreFields game={game} awayLabel={`${away} score (away)`} homeLabel={`${home} score (home)`} />
    </LeagueForm>
  );
}
