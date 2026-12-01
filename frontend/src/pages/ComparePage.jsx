import { useState } from 'react';
import { getPlayersWithTeams, getPlayerStats } from '../api.js';
import useRequest from '../hooks/useRequest.js';
import PlayerSearch from '../components/PlayerSearch.jsx';

const statistics = [
    { label: 'Games Recorded', key: 'gamesRecorded' },
    { label: 'At Bats', key: 'atBats' },
    { label: 'Hits', key: 'hits' },
    { label: 'Home Runs', key: 'homeRuns' },
    { label: 'RBIs', key: 'rbis' },
    { label: 'Runs Scored', key: 'runs' },
    { label: 'Strikeouts', key: 'strikeouts' },
    { label: 'Walks', key: 'walks' },
    { label: 'Batting Average', key: 'battingAverage' },
];

export default function ComparePage() {
    const { status, data } = useRequest(getPlayersWithTeams);

    const [playerOne, setPlayerOne] = useState('');
    const [playerTwo, setPlayerTwo] = useState('');
    const [comparison, setComparison] = useState(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const players = [...(data?.rows ?? [])].sort((a, b) =>
        a.lastName.localeCompare(b.lastName)
    );

    async function comparePlayers() {
        setError('');
        setComparison(null);
        setLoading(true);

        try {
            const [first, second] = await Promise.all([
                getPlayerStats(playerOne),
                getPlayerStats(playerTwo)
            ]);

            setComparison({ first, second });
        } catch {
            setError('Unable to retrieve player statistics.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <section className="results-section" aria-labelledby="compare-title">
            <div className="results-heading">
                <h1 id="compare-title">Compare Players</h1>
            </div>
            <p className="section-description">Compare player statistics from the 2026 MLB season.</p>

            {status === 'loading' && <p>Loading players...</p>}

            {status === 'error' && (
                <p className="error-message">
                    Unable to load players.
                </p>
            )}

            <div className="filter-bar">
                <PlayerSearch
                    label="Player One"
                    players={players}
                    value={playerOne}
                    disabled={loading || status !== 'success'}
                    onChange={value => {
                        setPlayerOne(value);
                        setComparison(null);
                        setError('');
                    }}
                />

                <PlayerSearch
                    label="Player Two"
                    players={players}
                    value={playerTwo}
                    disabled={loading || status !== 'success'}
                    onChange={value => {
                        setPlayerTwo(value);
                        setComparison(null);
                        setError('');
                    }}
                />

                <button
                    type="button"
                    className="primary-button"
                    onClick={comparePlayers}
                    disabled={
                        !playerOne ||
                        !playerTwo ||
                        playerOne === playerTwo ||
                        loading
                    }
                >
                    {loading ? 'Loading...' : 'Compare'}
                </button>
            </div>

            {error && <p className="error-message">{error}</p>}

            {comparison && (
                <div className="table-container" role="region" aria-label="Player comparison results" tabIndex={0}>
                    <table>
                        <thead>
                        <tr>
                            <th>Statistic</th>
                            <th>
                                {comparison.first.firstName}{' '}
                                {comparison.first.lastName}
                            </th>
                            <th>
                                {comparison.second.firstName}{' '}
                                {comparison.second.lastName}
                            </th>
                        </tr>
                        </thead>

                        <tbody>
                        {statistics.map(stat => {
                            const firstValue = comparison.first[stat.key];
                            const secondValue = comparison.second[stat.key];

                            const first = Number(firstValue);
                            const second = Number(secondValue);

                            const valid = firstValue != null && secondValue != null;
                            const lowerIsBetter = stat.key === 'strikeouts';

                            const firstWins = valid &&
                                (lowerIsBetter ? first < second : first > second);

                            const secondWins = valid &&
                                (lowerIsBetter ? second < first : second > first);

                            return (
                                <tr key={stat.key}>
                                    <th scope="row">{stat.label}</th>

                                    <td className={firstWins ? 'better-stat' : ''}>
                                        {firstValue ?? 'N/A'}
                                    </td>

                                    <td className={secondWins ? 'better-stat' : ''}>
                                        {secondValue ?? 'N/A'}
                                    </td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}
