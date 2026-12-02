import { useRef, useState } from 'react';
import { createLeagueEntry, deleteLeagueEntry, getLeague, recordLeagueView, saveLeagueScore } from '../api.js';
import LeagueDeleteDialog from '../components/LeagueDeleteDialog.jsx';
import { CreateGameForm, CreatePlayerForm, CreateTeamForm, EditScoreForm } from '../components/LeagueForms.jsx';
import useRequest from '../hooks/useRequest.js';
import './league.css';

const sections = [
  { key: 'teams', label: 'Teams', singular: 'Team', id: 'teamId' },
  { key: 'players', label: 'Players', singular: 'Player', id: 'playerId' },
  { key: 'games', label: 'Games', singular: 'Game', id: 'gameId' },
];
const formatDate = new Intl.DateTimeFormat('en-US', {
  year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
});
const playerName = player => `${player.firstName} ${player.lastName}`;
const teamOrder = (a, b) => b.views - a.views || a.teamName.localeCompare(b.teamName);
const playerOrder = (a, b) => b.views - a.views || playerName(a).localeCompare(playerName(b));
const gameOrder = (a, b) => b.gameDate.localeCompare(a.gameDate) || b.gameId - a.gameId;

function TeamList({ teams, players, selectedId, onInspect, onDelete, saving }) {
  if (!teams.length) return <p className="league-empty">Add your first team to start building a roster.</p>;

  return (
    <ul className="league-list">
      {teams.map(team => {
        const roster = players.filter(player => player.teamId === team.teamId);
        const expanded = team.teamId === selectedId;
        return (
          <li key={team.teamId}>
            <div className="league-list-row">
              <span className="league-abbreviation">{team.abbreviation}</span>
              <div className="league-row-content">
                <strong>{team.teamName}</strong>
                <p>{team.city} · {roster.length} {roster.length === 1 ? 'player' : 'players'}</p>
              </div>
              <div className="league-row-actions">
                <button className="league-button" type="button" aria-expanded={expanded} onClick={() => onInspect(team.teamId)}>
                  {expanded ? 'Hide roster' : 'View roster'}
                </button>
                <button
                  className="league-button league-delete-link"
                  type="button"
                  aria-label={`Delete ${team.teamName}`}
                  disabled={saving}
                  onClick={() => onDelete({ id: team.teamId, name: team.teamName })}
                >
                  Delete
                </button>
              </div>
            </div>
            {expanded && (
              <div className="league-detail">
                {roster.length
                  ? <ul>{roster.map(player => <li key={player.playerId}>{playerName(player)}{player.position && ` · ${player.position}`}</li>)}</ul>
                  : <p>No players on this roster yet.</p>}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function PlayerList({ players, teamNames, selectedId, onInspect, onDelete, saving }) {
  if (!players.length) return <p className="league-empty">Players will appear here as you add them to teams.</p>;

  return (
    <ul className="league-list">
      {players.map(player => {
        const expanded = player.playerId === selectedId;
        const name = playerName(player);
        return (
          <li key={player.playerId}>
            <div className="league-list-row">
              <div className="league-row-content">
                <strong>{name}</strong>
                <p>{teamNames.get(player.teamId)}{player.position && ` · ${player.position}`}</p>
              </div>
              <div className="league-row-actions">
                <button className="league-button" type="button" aria-expanded={expanded} onClick={() => onInspect(player.playerId)}>
                  {expanded ? 'Hide details' : 'View details'}
                </button>
                <button
                  className="league-button league-delete-link"
                  type="button"
                  aria-label={`Delete ${name}`}
                  disabled={saving}
                  onClick={() => onDelete({ id: player.playerId, name })}
                >
                  Delete
                </button>
              </div>
            </div>
            {expanded && (
              <dl className="league-detail">
                <div><dt>Position</dt><dd>{player.position ?? 'Unspecified'}</dd></div>
                <div><dt>Jersey number</dt><dd>{player.jerseyNumber ?? 'Unspecified'}</dd></div>
              </dl>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function GameList({ games, teamNames, selectedId, onSelect, onSave }) {
  if (!games.length) return <p className="league-empty">Games will appear here when you add them.</p>;

  return (
    <ul className="league-list">
      {games.map(game => {
        const away = teamNames.get(game.awayTeamId);
        const home = teamNames.get(game.homeTeamId);
        const scored = game.homeScore !== null;
        const expanded = game.gameId === selectedId;
        return (
          <li key={game.gameId}>
            <div className="league-list-row">
              <div className="league-row-content">
                <strong>{away} at {home}</strong>
                <p><time dateTime={game.gameDate}>{formatDate.format(new Date(game.gameDate))}</time> · {scored ? 'Final' : 'Score pending'}</p>
                {scored && <p className="league-score">{away} {game.awayScore} · {home} {game.homeScore}</p>}
              </div>
              <button className="league-button" type="button" aria-expanded={expanded} onClick={() => onSelect(expanded ? null : game.gameId)}>
                {scored ? 'Edit score' : 'Enter score'}
              </button>
            </div>
            {expanded && (
              <div className="league-detail">
                <EditScoreForm
                  game={game} away={away} home={home}
                  onCancel={() => onSelect(null)}
                  onSave={fields => onSave(game.gameId, fields)}
                />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function LeagueWorkspace({ initialLeague }) {
  const [league, setLeague] = useState(initialLeague);
  const [section, setSection] = useState(sections[0]);
  const [selectedId, setSelectedId] = useState(null);
  const [notice, setNotice] = useState('');
  const [viewError, setViewError] = useState('');
  const [expired, setExpired] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [pendingWrites, setPendingWrites] = useState(0);
  const sectionHeading = useRef(null);
  const teams = [...league.teams].sort(teamOrder);
  const players = [...league.players].sort(playerOrder);
  const games = [...league.games].sort(gameOrder);
  const teamNames = new Map(teams.map(team => [team.teamId, team.teamName]));
  const collection = section.key;

  function switchSection(nextSection) {
    setSection(nextSection);
    setSelectedId(null);
    setNotice('');
    setViewError('');
  }

  async function create(fields) {
    setPendingWrites(count => count + 1);
    try {
      const entry = await createLeagueEntry(collection, fields);
      setLeague(current => ({ ...current, [collection]: [...current[collection], entry] }));
      setNotice(`${section.singular} added.`);
    } catch (error) {
      if (error.status === 401) setExpired(true);
      throw error;
    } finally {
      setPendingWrites(count => count - 1);
    }
  }

  async function saveScore(id, fields) {
    setPendingWrites(count => count + 1);
    try {
      const scores = await saveLeagueScore(id, fields);
      setLeague(current => ({
        ...current,
        games: current.games.map(game => game.gameId === id ? { ...game, ...scores } : game),
      }));
      setSelectedId(current => current === id ? null : current);
      setNotice('Score saved.');
    } catch (error) {
      if (error.status === 401) setExpired(true);
      throw error;
    } finally {
      setPendingWrites(count => count - 1);
    }
  }

  async function remove() {
    const { id, name } = pendingDelete;
    try {
      await deleteLeagueEntry(collection, id);
    } catch (error) {
      if (error.status === 401) {
        setExpired(true);
        return;
      }
      throw error;
    }

    setLeague(current => collection === 'teams' ? {
      teams: current.teams.filter(team => team.teamId !== id),
      players: current.players.filter(player => player.teamId !== id),
      games: current.games.filter(game => game.homeTeamId !== id && game.awayTeamId !== id),
    } : {
      ...current,
      players: current.players.filter(player => player.playerId !== id),
    });
    setSelectedId(current => current === id ? null : current);
    setPendingDelete(null);
    setNotice(`${name} deleted.`);
    requestAnimationFrame(() => sectionHeading.current?.focus());
  }

  async function inspect(id) {
    setViewError('');
    setSelectedId(selectedId === id ? null : id);
    if (selectedId === id) return;
    try {
      await recordLeagueView(collection, id);
      setLeague(current => ({
        ...current,
        [collection]: current[collection].map(entry =>
          entry[section.id] === id ? { ...entry, views: entry.views + 1 } : entry
        ),
      }));
    } catch (error) {
      if (error.status === 401) setExpired(true);
      else setViewError('Could not save this view for your personalized order.');
    }
  }

  if (expired) return <LeagueSignIn expired />;

  const needsTeams = (collection === 'players' && teams.length === 0) || (collection === 'games' && teams.length < 2);

  return (
    <>
      <div className="league-tabs" role="group" aria-label="My League sections">
        {sections.map(item => (
          <button key={item.key} type="button" disabled={pendingWrites > 0} onClick={() => switchSection(item)} aria-pressed={collection === item.key}>
            {item.label} <span>{league[item.key].length}</span>
          </button>
        ))}
      </div>
      {!needsTeams && <a className="league-form-link" href="#league-create">Add {section.singular.toLowerCase()}</a>}
      <p className="league-notice" role="status">{notice}</p>
      <div className="league-workspace">
        <section aria-labelledby="league-section-title">
          <div className="league-list-heading">
            <h2 id="league-section-title" ref={sectionHeading} tabIndex={-1}>{section.label}</h2>
            {collection !== 'games' && <span>Most viewed first</span>}
          </div>
          {viewError && <p className="error-message" role="alert">{viewError}</p>}
          {collection === 'teams' && <TeamList teams={teams} players={players} selectedId={selectedId} onInspect={inspect} onDelete={setPendingDelete} saving={pendingWrites > 0} />}
          {collection === 'players' && <PlayerList players={players} teamNames={teamNames} selectedId={selectedId} onInspect={inspect} onDelete={setPendingDelete} saving={pendingWrites > 0} />}
          {collection === 'games' && <GameList games={games} teamNames={teamNames} selectedId={selectedId} onSelect={setSelectedId} onSave={saveScore} />}
        </section>

        <div className="league-create" id="league-create" tabIndex={-1} key={collection}>
          {needsTeams ? (
            <>
              <h2>{collection === 'games' ? 'Add two teams first' : 'Add a team first'}</h2>
              <p className="league-note">Create {collection === 'games' ? 'two teams to schedule a game' : 'a team to give your player a roster'}.</p>
              <button className="league-button" type="button" onClick={() => switchSection(sections[0])}>Go to teams</button>
            </>
          ) : (
            <>
              {collection === 'teams' && <CreateTeamForm onSave={create} />}
              {collection === 'players' && <CreatePlayerForm teams={teams} onSave={create} />}
              {collection === 'games' && <CreateGameForm teams={teams} onSave={create} />}
            </>
          )}
        </div>
      </div>
      {pendingDelete && (
        <LeagueDeleteDialog
          entry={pendingDelete}
          kind={section.singular.toLowerCase()}
          onDelete={remove}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </>
  );
}

function LeagueSignIn({ expired }) {
  return (
    <div className="league-sign-in">
      <h2>{expired ? 'Your session expired' : 'Log in to open your league'}</h2>
      <p>{expired ? 'Log in again to continue.' : 'Your teams, players, and scores are saved to your account.'}</p>
      <div className="league-form-actions">
        <a className="league-button primary-button" href="/login.html?next=league">Log In</a>
        {!expired && <a href="/register.html?next=league">Create an account</a>}
      </div>
    </div>
  );
}

export default function LeaguePage() {
  const { status, data } = useRequest(getLeague);

  return (
    <section className="results-section league-section" aria-labelledby="league-title">
      <div className="results-heading">
        <h1 id="league-title">My League</h1>
      </div>
      <p className="section-description">Create your own teams and players, then track games and scores.</p>
      {status === 'loading' && <p className="league-note" role="status">Loading your league…</p>}
      {status === 'error' && (
        <div className="league-sign-in">
          <p className="error-message" role="alert">Could not load your league. Please try again.</p>
          <button className="league-button" type="button" onClick={() => window.location.reload()}>Try again</button>
        </div>
      )}
      {status === 'success' && (data ? <LeagueWorkspace initialLeague={data} /> : <LeagueSignIn />)}
    </section>
  );
}
