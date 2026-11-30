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
        <section className="results-section">
            <h2>Compare Players</h2>
            <p>Compare player statistics from the 2026 MLB season.</p>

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
                <div className="table-container">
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
                        {statistics.map(stat => (
                            <tr key={stat.key}>
                                <td>{stat.label}</td>
                                <td>{comparison.first[stat.key] ?? 'N/A'}</td>
                                <td>{comparison.second[stat.key] ?? 'N/A'}</td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}