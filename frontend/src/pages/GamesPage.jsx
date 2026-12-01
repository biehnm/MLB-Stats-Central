import { useState } from 'react';
import { getGamesWithTeams } from '../api.js';
import DataTable from '../components/DataTable.jsx';
import FilterBar from '../components/FilterBar.jsx';
import FilterSelect from '../components/FilterSelect.jsx';
import GameRow from '../components/GameRow.jsx';
import ResultsSection from '../components/ResultsSection.jsx';
import TeamFilter from '../components/TeamFilter.jsx';
import { formatGameStatus } from '../gameStatus.js';
import useRequest from '../hooks/useRequest.js';

const columns = ['Game ID', 'Date', 'Home Team', 'Away Team', 'Score', 'Status'];
const loading = 'Loading games...';

export default function GamesPage() {
  const { status, data } = useRequest(getGamesWithTeams);
  const [team, setTeam] = useState('');
  const [gameStatus, setGameStatus] = useState('');

  const games = data?.rows ?? [];
  const teams = data?.teams ?? [];
  const teamNames = new Map(teams.map(team => [team.teamId, team.teamName]));

  const statuses = [...new Set(games.map(game => game.gameStatus))]
      .sort()
      .map(value => ({ value, label: formatGameStatus(value) }));

  // Filter games by team and sort chronologically.
  const teamGames = games.filter(game =>
      !team ||
      String(game.homeTeamId) === team ||
      String(game.awayTeamId) === team
  ).sort((a, b) =>
      new Date(a.gameDate) - new Date(b.gameDate) ||
      a.gameId - b.gameId
  );

  // Calculate the running record for the selected team.
  let wins = 0;
  let losses = 0;
  let currentSeason = null;

  const gamesWithRecords = teamGames.map(game => {
    let result = '—';
    let record = '—';

    if (team) {
      if (game.seasonYear !== currentSeason) {
        wins = 0;
        losses = 0;
        currentSeason = game.seasonYear;
      }

      if (
          game.gameStatus === 'Final' &&
          game.homeScore != null &&
          game.awayScore != null
      ) {
        const isHome = String(game.homeTeamId) === team;

        const teamScore = Number(
            isHome ? game.homeScore : game.awayScore
        );

        const opponentScore = Number(
            isHome ? game.awayScore : game.homeScore
        );

        if (teamScore > opponentScore) {
          wins++;
          result = 'W';
        } else if (teamScore < opponentScore) {
          losses++;
          result = 'L';
        }

        record = `${wins}-${losses}`;
      }
    }

    return { ...game, result, record };
  });

  // Apply the status filter after calculating records.
  const matches = gamesWithRecords.filter(game =>
      !gameStatus || game.gameStatus === gameStatus
  );

  const displayedColumns = team
      ? [...columns, 'Result', 'Record']
      : columns;

  function clearFilters() {
    setTeam('');
    setGameStatus('');
  }

  const count = {
    loading,
    success: `Showing ${matches.length} of ${games.length} games`
  }[status];

  const message = {
    loading,
    error: 'Unable to load game data.',
    success: matches.length === 0
        ? 'No games match these filters.'
        : undefined,
  }[status];

  return (
      <ResultsSection
          title="Game Schedule"
          countId="game-count"
          count={count}
          error={status === 'error' && 'Could not load games. Please try again.'}
          filters={status === 'success' && (
              <FilterBar
                  onClear={clearFilters}
                  canClear={Boolean(team || gameStatus)}
              >
                <TeamFilter
                    teams={teams}
                    value={team}
                    onChange={setTeam}
                />

                <FilterSelect
                    label="Status"
                    allLabel="All statuses"
                    options={statuses}
                    value={gameStatus}
                    onChange={setGameStatus}
                />
              </FilterBar>
          )}
      >
        <DataTable
            columns={displayedColumns}
            bodyId="games-table"
            label="Game schedule results"
            message={message}
        >
          {matches.map(game => (
              <GameRow
                  key={game.gameId}
                  game={game}
                  teamNames={teamNames}
                  showRecord={Boolean(team)}
              />
          ))}
        </DataTable>
      </ResultsSection>
  );
}
